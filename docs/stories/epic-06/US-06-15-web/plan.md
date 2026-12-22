---
artifact_type: implementation_plan
story: US-06-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T19:57:17Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-15-web — Plan

## Approach

Step 3 is a new gate and client step in `onboarding` that places the existing `PlanForm` with six optional create-mode props. Reopened step 2 reuses `EditGoalForm` with the four options `EditProjectForm` already has, and is built like `ReviewProjectStep`. Both forms are now used from two folders, so each moves to its own folder (§8) and is exported through a `client.ts`. `goal` is carried through Welcome and step 1 by adding one optional argument to the href helpers and one parameter reader built on the existing schema. No BFF handler, no new library; every outcome of Confirm and Save is already mapped by `usePlanForm` / `useEditGoalForm`.

## Changes

Order: types → utils → requests/api → hooks → components → route. "move" = `git mv` by the implementor, with imports fixed.

| # | File | What and why | AC |
| - | ---- | ------------ | -- |
| 1 | `lib/api/list-eligible-goals.ts` (modify) | `EligibleGoal` gains `projectId: string`, read from `project.id` in `toItem` (a non-string drops the item, as for `name`) | AC-1 |
| 3 | `onboarding/utils/wizard-project-param.ts` (modify) | one `idParam(key)` builder over the existing schema; exports `wizardProjectParam(query)` (unchanged behaviour) and `wizardGoalParam(query): WizardProjectParam` | AC-1, 5, 7 |
| 4 | `onboarding/utils/wizard-hrefs.ts` (modify) | `projectStepHref(l, id?, goalId?)`, `welcomeHref(l, projectId?, goalId?)`: encoded `goal` only when given | AC-7 |
| 5 | `onboarding/utils/first-goal-title.ts` (create) | `firstGoalTitle(messages, query): string`: `goal.reviewPageTitle` when `wizardGoalParam` is an id, else `goal.pageTitle` | AC-5 |
| 6 | `onboarding/utils/require-wizard-goal.ts` (create) | `requireWizardGoal(locale, goalId, projectId): Promise<Goal \| null>`, server-only, `cache(getGoal)`, shaped like `require-wizard-project.ts`; Dashboard `replace` for `archived`, `status ≠ 'active'`, `project.archived`, `project.id ≠ projectId`, codes `forbidden`, `goal_not_found`, `validation_failed`; `null` otherwise; session end via `redirectIfSessionEnded` | AC-5, 6 |
| 7 | `onboarding/constants.ts` (create) | `WEEKLY_FOCUS_STEP_TITLE_ID = 'weekly-focus-step-title'` | AC-1 |
| 8 | `focus/utils/is-opening-goal-only.ts` (create) | `isOpeningGoalOnly(rows: PlanRow[], goalId: string): boolean`: one row, that Goal, field `''` (the untouched rule) | AC-4 |
| 9 | `focus/types.ts` (modify) | `PlanFormProps`: create branch gains the six props; `onCancel` moves out of the common part into the edit and plain-create branches and is absent when `backAction` is given (type: a wizard branch `{ openingGoal: EligibleGoal; backAction: ReactNode; submitLabel: string; noGoalsLeftHint: string; titleId: string; planExistsText: string; onCancel?: undefined }`) | AC-1–4 |
| 10 | `focus/hooks/use-plan-form.ts` (modify) | initial rows from `openingGoal` (same row shape as `add`); `isDirty` via `isOpeningGoalOnly` for that branch; mount focus on its field (`fieldRefs`) instead of Add a goal / Cancel; toast description `planExistsText ?? text.planExistsText`; `handleCancel` calls `onCancel?.()`; returns what the view needs (`titleId`, hint, label) | AC-1–4 |
| 11 | `focus/components/plan-form/` (move) | `week-tab-gate/plan-form.tsx` → `plan-form/index.tsx` with its only-it parts: `plan-form-hint`, `plan-form-row`, `plan-notice-line`, `plan-reorder-handle`, `plan-reorder-line`, `plan-status-line`, `plan-total`, and `plan-form.spec.tsx` → `plan-form/index.spec.tsx` (its `./plan-form` import becomes `./index`; every other relative path keeps its depth). Importers' paths are checked with `grep`: only `weekly-plan-create`, `weekly-plan-edit` and the parts themselves import them | §8 |
| 12 | `focus/components/plan-form/index.tsx` (modify) | `aria-labelledby={titleId ?? WEEK_TAB_TITLE_ID}`; hint `noGoalsLeftHint ?? text.noGoalsLeft`; `backAction ?? <Cancel Button>`; submit text `submitLabel ?? (edit ? editText.save : text.confirm)` | AC-1, 4 |
| 13 | `week-tab-gate/weekly-plan-create.tsx`, `weekly-plan-edit.tsx` (modify) | import `../plan-form` | — |
| 14 | `focus/client.ts` (create) | `export { PlanForm } from './components/plan-form';` (index.ts also exports gates) | §8 |
| 15 | `focus/index.ts` (modify) | add `requireEligibleGoals`, `requireWeeklyPlan` (exist, not exported) | AC-1 |
| 16 | `goals/components/edit-goal-form/` (move) | `edit-goal-gate/edit-goal-form.tsx` → `edit-goal-form/index.tsx`; spec → `index.spec.tsx` (import `./index`) | §8 |
| 17 | `goals/components/edit-goal-form/index.tsx` (modify) | options as `EditProjectForm`: `backAction?`, `submitLabels?: { submit; submitting }` (then `ArrowRight` for `Check`), `onSaved?`, `archivedHref?`; `backAction ?? Cancel` | AC-5, 6 |
| 18 | `goals/hooks/use-edit-goal-form.ts` (modify) | args `onSaved?`, `archivedHref?`. In `onSubmit`: `onSaved` and no `hasChanges` → call `onSaved()`, no request. `updated` with `onSaved`: `hasLeft = true; await leave(); onSaved()` (no `router.replace`). `archived`: `leaveFor(archivedHref ?? /<l>/goals/<id>)` | AC-5, 6 |
| 19 | `goals/components/edit-goal-gate/edit-goal.tsx` (modify) | import `../edit-goal-form` | — |
| 20 | `goals/client.ts` (modify) | export `EditGoalForm` | §8 |
| 21 | `onboarding/components/wizard-load-error/index.tsx` (create) | client `WizardLoadError({ text }: { text: { title: string; text: string; retry: string } })`: `StateBlock` + Try again (`useRetryLoad`), like `WeekLoadError` without the week mark | AC-1, 5 |
| 22 | `onboarding/hooks/use-weekly-focus-step.ts` (create) | `useWeeklyFocusStep(): { onConfirmed; onPlanExists; onGoalsRefused; onDiscard }`; the first two `router.replace(/<l>/dashboard)`, the last two do nothing (C5; no navigation from an unmounted hook) | AC-2, 3 |
| 23 | `onboarding/components/weekly-focus-step-gate/weekly-focus-step.tsx` (create) | client `WeeklyFocusStep({ week: { weekStart; weekEnd }, eligibleGoals, goal })`: week line (`Calendar`, `formatCalendarRange`, spec classes), `PlanForm` with the wizard props (`openingGoal` = the Goal's `EligibleGoal`, `backAction` = `WizardBackLink` → `goalStepHref(l, p, g)`, `submitLabel` = `weeklyFocus.confirm`, `noGoalsLeftHint`, `titleId`, `planExistsText`); the hook's four handlers | AC-1–4 |
| 24 | `…/weekly-focus-step-gate/index.tsx` (create) | server `WeeklyFocusStepGate({ locale, searchParams })`: gate order of the spec (params → `requireTodayWeek` → `requireWeeklyPlan` + `requireEligibleGoals` in `Promise.all` → plan not `null` → Dashboard → Goal eligible and `projectId` = `project` → step); `WizardLoadError` with `messages.focus.page.loadError` | AC-1 |
| 25 | `onboarding/hooks/use-review-goal-step.ts` (create) | `useReviewGoalStep(goal)`: `useEditPage(goal.version)` + `handleSaved`: `markEntryForReload(goalStepHref(l, p, g))`, `router.push(weeklyFocusHref(l, p, g))` | AC-5 |
| 26 | `…/first-goal-step-gate/review-goal-step.tsx` (create) | client `ReviewGoalStep({ goal, today })`: stale `Banner` (`goals.edit.stale`) + `EditGoalForm` (`key={goal.version}`, `returnHref` = step 1, `backAction` → `projectStepHref(l, p, g)`, `submitLabels`, `onSaved`, `archivedHref` = Dashboard) | AC-5, 6 |
| 27 | `…/first-goal-step-gate/index.tsx` (modify) | owns the `h1`/subtitle by mode (create keys or `goal.review*`); steps (1)–(5) of the spec: `project` invalid → Dashboard; `goal` invalid → Dashboard; none → create step; id → `requireWizardGoal` + `requireToday` in parallel (no Active Projects read), `null` → `WizardLoadError` with `messages.goals.details.loadError` | AC-5, 6 |
| 28 | `first-project-step-gate/index.tsx`, `review-project-step.tsx`, `use-review-project-step.ts`, `create-first-project-link/index.tsx` (modify) | read `wizardGoalParam`; an id is passed as `goalId?`; Back → `welcomeHref(l, p, g)`; save marks `projectStepHref(l, p, g)`, pushes `goalStepHref(l, p, g)`; the link calls `projectStepHref(l, p, g)`; a malformed `goal` is dropped | AC-7 |
| 29 | `onboarding/index.ts` (modify) | export `WeeklyFocusStepGate`, `firstGoalTitle`, `WEEKLY_FOCUS_STEP_TITLE_ID` | AC-1 |
| 30 | `i18n/messages/en.json`, `uk.json` (modify) | the ten new keys of the spec → Strings, `onboarding.weeklyFocus.*` and `onboarding.goal.review*` | AC-1, 5 |
| 31 | `app/[locale]/(onboarding)/onboarding/weekly-focus/page.tsx` (create) | `generateMetadata` → `weeklyFocus.pageTitle`; `WizardProgress step={3}`, `h1.page-title id=WEEKLY_FOCUS_STEP_TITLE_ID`, subtitle, `Suspense fallback={<WizardFormFallback />}` around the gate; `searchParams` passed unread | AC-1 |
| 32 | `app/[locale]/(onboarding)/onboarding/goal/page.tsx` (modify) | drops `h1`/subtitle (they move into the gate, #27); `generateMetadata` takes `searchParams` → `firstGoalTitle` | AC-5 |

## Impact

- Existing tests with a changed expectation: rows `update` in the matrix (goal `page.spec`, `first-goal-step-gate/index.spec`, `list-eligible-goals.spec`).
- Setup only (typecheck names them): every fixture typed `EligibleGoal` gets `projectId` (`plan-form`, `weekly-plan-create/edit/guard`, `week-tab-gate/index`, `use-plan-form`, `use-plan-reorder`, `use-weekly-plan-edit`, `require-eligible-goals` specs); `use-review-project-step` callers pass `goalId` as an optional second argument.
- Must not change: the Week tab forms and Edit Goal (moved specs run unchanged); `PlanForm` without `openingGoal` keeps its mount focus and dirty rule (D-06-32).
- Requests: step 3 renders with one `GET /weeks/today` + one plan read + the eligible Goals (paged, ADR-013; bounded by the user's Active Goals, here one per fresh Workspace); step 2 with one `GET /goals/{id}` + today, fewer than before (no Active Projects read). Confirm is one `POST` under the form's own lock; Save one `PATCH`, none when unchanged.
- Second request: a double Confirm is stopped by `isLocked`; a plan made elsewhere is a handled `409`; a stale Goal `version` is a `409` with re-read, no retry.
- Unmount: after Discard during Saving a `201` may land; `onConfirmed` of the unmounted step must not navigate again. `useWeeklyFocusStep` only navigates inside the callbacks `usePlanForm` runs after `leave()`; the step test covers it .
- Spec review F2 (hint wording for a user with other Goals) is carried as specified; F3 needs no row.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | ----- | ----------------------------------- |
| 01 | React Compiler | no manual memoisation (#10, 22, 25) |
| 04 | URL filters | `goal` is read with the one Zod schema and `.catch`, a repeated or empty value is `invalid` (#3) |
| 06 | Suspense | the page renders the static frame, the gate sits in `Suspense`; the page reads no `searchParams` (#31, 32) |
| 07 | BFF errors | no new BFF; outcomes come from existing request mappers; `requireWizardGoal` maps codes as `requireWizardProject` (#6) |
| 08 | File roles | UI files only render; logic in hooks (#10, 18, 22, 25) and utils (#3–6, 8); forms imported from two folders get their own folder and a `client.ts` export (#11, 14, 16, 20); no `index.ts` past `client.ts` (#14); types only in `types.ts` (#9) |
| 09 | Styles | the week-line class set is used once (grep: no other site), kept inline in #23; no new token or class |
| 09a | Interactive elements | Back and Skip Setup stay `GuardedLink`s (#23); no new control |
| 10 | Localization | every new text via `messages` with `en` + `uk` (#30); reused keys named in the spec |
| 10a | Form primitives | Edit Goal fields unchanged; no new field primitive (#17) |
| 12 | Tests | server gates and `requireWizardGoal` mock `next/navigation`; sonner toasts dismissed in `afterEach`; no integration test (no BFF change) |
| 13 | Browser navigation | `markEntryForReload` before the push to step 3 (#25); `router.replace` after Confirm so Back skips the finished step (#22) |

## Decisions

- No library, no ADR. `redirect(…, RedirectType.replace)` and `router.replace` as the spec cites: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/redirect.md`, `…/04-functions/use-router.md`; static metadata and the unread `searchParams`: `…/04-functions/generate-metadata.md`, `…/03-file-conventions/page.md`.
- `PlanForm` props stay flat as in the spec; one discriminated branch carries them so `onCancel` is required only without `backAction`. 
- The untouched rule is a util (`isOpeningGoalOnly`), so it is unit-tested once and the component rows only prove the guard it feeds.
- `wizardProjectParam` and `wizardGoalParam` share one builder, not a second schema copy; the type name `WizardProjectParam` stays (a rename would touch four files for no behaviour).

## AC → test matrix

| AC | Level | Test file | Cases |
| -- | ----- | --------- | ----- |
| AC-1 gate | component (server) | `onboarding/components/weekly-focus-step-gate/index.spec.tsx` | missing / repeated `project`, `goal` → Dashboard `replace`, no read; plan exists; Goal not eligible; Goal of another Project; failed today / plan / eligible read → `WizardLoadError` with the weekly-plan texts |
| AC-1 Default | component | `…/weekly-focus-step-gate/weekly-focus-step.spec.tsx` | week line en/uk; one row; empty field focused; wizard hint; Confirm and Finish `aria-disabled`; table named by the `h1` id; no "up to 3" |
| AC-2, 3 | component | same file | `201`: one `POST` `{version:0, goals:[{goalId, plannedAttention}]}`, `replace` Dashboard, no push, no toast; `409 stale_write`: warning toast + wizard text, `replace`; Goal refusal: row marked, no `refresh`, no navigation; week refusal toast; `5xx` toast, value kept, one request |
| AC-4 | component | same file | Back href `goalStepHref` with both ids; untouched: no dialog; changed (number, removed row, added row): Unsaved Changes, Stay keeps, Discard follows the link; no `POST` to `/api/focus/plans/[week]` in any case; Skip Setup the same |
| AC-4 rule | unit (spec said hook; the util owns the rule) | `focus/utils/is-opening-goal-only.spec.ts` | one row empty → true; a number, another Goal, two rows, no rows, emptied again → as the rule |
| AC-1 page | component (page) | `app/[locale]/(onboarding)/onboarding/weekly-focus/page.spec.tsx` | progress step 3; one `h1` with the id; gate in `Suspense`; query not awaited; metadata en/uk |
| AC-5 step 2 | component | `first-goal-step-gate/review-goal-step.spec.tsx` | header en/uk; Project as text, no Progress; Back first → `projectStepHref`; unchanged: no request, `replaceState` + one push; changed: one `PATCH` with `version`, then the same; Back and Skip Setup untouched vs changed (Discard, no request) |
| AC-6 outcomes | component | same file | `stale_write`: banner + re-read, no push; `goal_archived` / `project_archived`: warning toast + `replace` Dashboard; `field_errors` message; `unexpected` toast |
| AC-5, 6 gate | component (server) | `update first-goal-step-gate/index.spec.tsx` | existing create-step cases keep their expectations, the header (`h1`, subtitle) is now asserted in the gate; new: invalid `goal` → Dashboard; `goal` without `project` → Dashboard; id → Goal + today read, no Active Projects; failed read → `WizardLoadError` with goal texts; header `review*` vs create |
| AC-5 page | component (page) | `update app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx` | `h1`/subtitle no longer rendered by the page; metadata title = create or review by `goal` |
| AC-5 title | unit | `onboarding/utils/first-goal-title.spec.ts` | no `goal` → `pageTitle`; id → `reviewPageTitle` |
| AC-6 util | unit | `onboarding/utils/require-wizard-goal.spec.ts` | archived, Completed, Project archived, other Project, 403, 404, 400 → Dashboard `replace`; 5xx → `null`; session end → sign-in redirect; an Active Goal of the Project → the Goal |
| AC-7 hrefs / param | unit | `onboarding/utils/wizard-hrefs.spec.ts`, `wizard-project-param.spec.ts` | `goal` added encoded only when given; `wizardGoalParam`: none / id / empty / repeated |
| AC-7 step 1, Welcome | component | `first-project-step-gate/review-project-step.spec.tsx`, `…/index.spec.tsx`, `create-first-project-link/index.spec.tsx` | Back → `welcomeHref(l,p,g)`; save marks `projectStepHref(l,p,g)` and pushes `goalStepHref(l,p,g)`; link carries `goal`; malformed `goal` dropped; without `goal` unchanged |
| Contract | unit | `update lib/api/list-eligible-goals.spec.ts` | mapped items carry `projectId`; an item without a string `project.id` fails the page |
| Regression | existing (moved, unchanged) | `focus/components/plan-form/index.spec.tsx`, `goals/components/edit-goal-form/index.spec.tsx` | all current cases, only the import path changed |
| AC-2 browser Back after Confirm | manual, deferred | — | Dashboard → Back lands on reopened step 2, never on step 3 |
| AC-4 browser Back / tab close with a number | manual, deferred | — | Unsaved Changes / browser confirmation appears |
| 320 px | manual, deferred | — | steps 3 and reopened 2: no horizontal page scroll |

## Checks

- `pnpm --filter @archipelago/web prisma:generate` first; then `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web build`: proves `focus/client.ts` and `goals/client.ts` reach no `server-only` code (§8) and the new route compiles.
- `node scripts/pattern-check.mjs --gate`.
- `src/components/component-folders.spec.ts` and `src/features/server-entries.spec.ts` pass (new folders, new `client.ts`).
