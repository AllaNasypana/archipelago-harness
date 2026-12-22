---
artifact_type: specification
story: US-06-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T19:52:44Z
produced_by: spec-writer
risk: normal
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T19:52:14Z, from: SPEC_REVIEW, key: changes_required }
---

# US-06-15-web — Set the first Weekly Focus in the onboarding wizard

## Summary

Step 3 of the wizard, `/onboarding/weekly-focus?project=<p>&goal=<g>`, shows the plan form of
EPIC-06 for the current week with the Goal of step 2 as a row with an empty field. Confirm and
Finish stores Original v1 and replaces the step with the Dashboard. Back reopens step 2 as the Edit
Goal form of the saved Goal; reopened step 1 and Welcome carry `goal`, so going back never
creates a second Goal.

## Acceptance criteria

- **AC-1** Given step 3 with both ids, an Active Goal `g` of the Active Project `p` and no
  plan for the current week, then the step names the current week ("This week: <range>") and shows
  the plan form with `g` as its one row, an empty Planned field holding the focus, the 1–5 Goals
  rule and no "up to 3" limit. Given a missing or malformed id, a `goal` that is not an eligible
  Goal of `p`, or a week that has a plan, then the Dashboard replaces the step. A failed read
  shows the Load error with Try again. _(ONB-AC-15; ONB-05; FR-007; BR-019; D-01-09; D-06-05;
  D-06-36; C1, C3; R1–R5)_
- **AC-2** Given a valid plan, when Confirm and Finish is pressed, then one `POST` with
  `version: 0` stores Original v1 of the current week and `router.replace` opens the Dashboard
  with no toast. Given the week got a plan meanwhile (`409 stale_write`), then a warning toast in
  the wizard wording shows and the Dashboard replaces the step. _(ONB-AC-17; FR-028; WF-AC-11;
  FR-049; D-06-09; ADR-012; C1; R8)_
- **AC-3** Given Confirm fails, then: a Goal refused (`goal_archived`, `goal_completed`,
  `project_archived`) marks its row and the step stays, with no re-read; a refused week shows the
  destructive toast with the week text; a network or `5xx` failure shows "Couldn't save the weekly
  plan" / "Your numbers are kept. Try again.", the values stay and nothing repeats. _(FR-049;
  ADR-016 §6; C5; R9)_
- **AC-4** Given Skip Setup or Back on step 3, then the untouched form leaves at once; a form with
  an entered number, a removed or an added row asks Unsaved Changes first. Skip Setup opens the
  Dashboard with no plan stored and the Project and Goal kept. _(ONB-AC-16, 18…22, 24; FR-050;
  D-06-32; R6, R13)_
- **AC-5** Given Back from step 3, then step 2 reads "Review your first goal" with the saved Goal
  in the Edit Goal form (Project as text, no Progress), Back first and Save and Continue last.
  Unchanged: no request, step 3 opens. Changed: one `PATCH` with the read `version`, then
  step 3. Neither creates a Goal. Back (to reopened step 1) and Skip Setup with a changed form ask
  Unsaved Changes first. _(FR-007 D42; FR-018; GOAL-AC-20, 21; D-06-04, D-06-35; R10,
  R11)_
- **AC-6** Given reopened step 2, then: `409 stale_write` shows the Edit Goal conflict banner and
  re-reads, with no retry; `409 goal_archived` / `project_archived` shows the Edit Goal warning
  toast, then the Dashboard; a `goal` that is not an Active Goal of the Active Project `p`
  (unknown, foreign, malformed, archived, Completed, other Project) opens the Dashboard (replace).
  _(ADR-012; D-06-36; C3, C4)_
- **AC-7** Given a saved Goal, when Back leads on from reopened step 2 to step 1 and to Welcome,
  then both keep `goal` in their URL and every way forward (Save and Continue, Create First
  Project) reaches step 2 in edit mode. _(FR-007 D42; C2; R12)_

## Out of scope

| Source | Why |
| --- | --- |
| ONB-AC-25…28 (Dashboard after onboarding) | EPIC-07 (D-01-02, D-06-04) |
| FR-028 D41 ordering, README Reordering | met by the reused `PlanForm`; handle disabled with one row, unchanged |
| BR-020, BR-022, WF-AC-04…10, §4.1 rules | enforced by the api and mirrored by the reused form; no new rule |
| README drift (ONB-07 line, screen table) | owner edits the README (clarification → Out of scope) |
| Stored onboarding state, ONB-07 resume | none (D-01-23, D-06-05) |
| api contract of US-06-02-api | unchanged; no BFF handler added |

## Design — web

### Route

| Item | Decision |
| --- | --- |
| Step 3 | `app/[locale]/(onboarding)/onboarding/weekly-focus/page.tsx`, inside the existing wizard `layout.tsx` (`WizardFrame`); no sidebar (FR-045) |
| Static frame | `WizardProgress step={3}`, `h1.page-title` with id `WEEKLY_FOCUS_STEP_TITLE_ID` (onboarding `constants.ts`) + subtitle; `<Suspense fallback={<WizardFormFallback />}>` around `WeeklyFocusStepGate` (§6) |
| Title | static `generateMetadata` → `onboarding.weeklyFocus.pageTitle` (`01-app/03-api-reference/04-functions/generate-metadata.md`) |
| Query | `searchParams` promise passed to the gate unread by the page (`01-app/03-api-reference/03-file-conventions/page.md`) |
| Redirects | `redirect(…, RedirectType.replace)` in gates/utils (`01-app/03-api-reference/04-functions/redirect.md`); after Confirm `router.replace` (`…/04-functions/use-router.md`) |
| Step 2 | heading and subtitle move from `goal/page.tsx` into `FirstGoalStepGate` (as step 1); `generateMetadata` reads `searchParams` through `firstGoalTitle` |
| `proxy.ts` | unchanged: the path is protected like the other steps |

**Step 3 gate order** (`WeeklyFocusStepGate`, server): (1) `project` or `goal` not one
non-empty value → Dashboard, no read; (2) `requireTodayWeek`, then `requireWeeklyPlan(weekStart)`
and `requireEligibleGoals` in parallel; a session end redirects (existing helpers); any other
failed read → `WizardLoadError` (focus `page.loadError` texts); (3) `plan` not `null` →
Dashboard; (4) `goal` not among the eligible Goals, or its `projectId` ≠ `project` →
Dashboard; (5) `WeeklyFocusStep`.

**Step 2 gate** (`FirstGoalStepGate`): (1) `project` not one non-empty value → Dashboard (as
now), whatever `goal` is; (2) `goal` present but not one non-empty value → Dashboard; (3) no
`goal` → the create step as now; (4) a `goal` id → `requireWizardGoal` + `requireToday` in
parallel, no Active Projects read; `null` from either → `WizardLoadError` (goals
`details.loadError` texts); (5) the reopened step.

### Components (`features/` by file role, §8)

| File | Role / change |
| --- | --- |
| `onboarding/components/weekly-focus-step-gate/index.tsx` | new server gate (order above) |
| `…/weekly-focus-step-gate/weekly-focus-step.tsx` | new client: week line (Calendar icon, `formatCalendarRange`, ADR-020) + `PlanForm` with the wizard props, `backAction` = `WizardBackLink` → `goalStepHref(l,p,g)`; Skip Setup is the frame's `SkipSetupLink` (`GuardedLink` → Dashboard); one hook call |
| `onboarding/hooks/use-weekly-focus-step.ts` | new: `onConfirmed` / `onPlanExists` → `router.replace(/<l>/dashboard)`; `onGoalsRefused`, `onDiscard` do nothing (C5; the navigation that asked goes on) |
| `onboarding/components/first-goal-step-gate/index.tsx` | change: header by mode; `goal` id → reopened step |
| `…/first-goal-step-gate/review-goal-step.tsx` | new client: conflict `Banner` (`goals.edit.stale`) + `EditGoalForm` with `backAction` (`WizardBackLink` → `projectStepHref(l,p,g)`), `submitLabels` (`saveAndContinue`, `goals.edit.submitting`), `onSaved`, `archivedHref` = Dashboard |
| `onboarding/hooks/use-review-goal-step.ts` | new, as `useReviewProjectStep`: `useEditPage(goal.version)`; `handleSaved` = `markEntryForReload(goalStepHref(l,p,g))`, then `router.push(weeklyFocusHref(l,p,g))` |
| `onboarding/components/wizard-load-error/index.tsx` | new client: `StateBlock` + Try again (`useRetryLoad`); prop `text: { title, text, retry }` |
| `onboarding/utils/require-wizard-goal.ts` | new, server-only, as `requireWizardProject`: `cache(getGoal)`; archived, `status ≠ active`, `project.archived`, `project.id ≠ p` → Dashboard; `forbidden`, `goal_not_found`, `validation_failed` → Dashboard; else `null` |
| `onboarding/utils/wizard-project-param.ts` | generalised by key (`project` \| `goal`), same schema; no second copy |
| `onboarding/utils/wizard-hrefs.ts` | `projectStepHref(l, id?, goalId?)`, `welcomeHref(l, projectId?, goalId?)` |
| `onboarding/utils/first-goal-title.ts` | new: `reviewPageTitle` when `goal` is an id, else `pageTitle` |
| `review-project-step.tsx`, `use-review-project-step.ts`, `first-project-step-gate/index.tsx` | carry `goal` (C2): Back → `welcomeHref(l,p,g)`; save → mark `projectStepHref(l,p,g)`, push `goalStepHref(l,p,g)` |
| `create-first-project-link/index.tsx` | `projectStepHref(l, p, g)` |
| `onboarding/index.ts`; new `onboarding/constants.ts` | export `WeeklyFocusStepGate`, `firstGoalTitle`; `WEEKLY_FOCUS_STEP_TITLE_ID` |
| `focus/components/plan-form/` | `PlanForm` moves to its own folder with the parts only it uses (now imported from two folders, §8); new create-mode props below |
| `focus/hooks/use-plan-form.ts` | opening Goal rows, dirty rule, mount focus, wizard `plan_exists` text |
| `focus/client.ts`, `focus/index.ts` | new `client.ts` exports `PlanForm`; `index.ts` adds `requireEligibleGoals`, `requireWeeklyPlan` |
| `lib/api/list-eligible-goals.ts` | `EligibleGoal` gains `projectId` (from `project.id` of the generated DTO; no contract change) |
| `goals/components/edit-goal-form/` | `EditGoalForm` moves to its own folder; options of `EditProjectForm`: `backAction`, `submitLabels` (then `ArrowRight`), `onSaved`, `archivedHref`; exported from `goals/client.ts` |
| `goals/hooks/use-edit-goal-form.ts` | with `onSaved`: `updated` and an unchanged submit call it (no `PATCH` when unchanged); `archived` leaves to `archivedHref` (default Goal Details) |

**`PlanForm` create-mode props** (all optional; the page form is unchanged without them):

| Prop | Effect |
| --- | --- |
| `openingGoal` | `EligibleGoal`; rows start as that Goal with `plannedAttention: ''`; excludes `opening` |
| `backAction` | `ReactNode` in place of Cancel; `onCancel` becomes optional, required only without `backAction` |
| `submitLabel` | replaces "Confirm Weekly Plan" |
| `noGoalsLeftHint` | replaces `focus.plan.form.noGoalsLeft` |
| `titleId` | id naming the table; default `WEEK_TAB_TITLE_ID` |
| `planExistsText` | description of the `plan_exists` warning toast; default `planExistsText` |

Dirty with `openingGoal`: the rows differ from the opening in Goals, order or the raw field text
(one row, that Goal, `''`); emptying the field again is untouched. Mount focus with
`openingGoal`: its Planned field (R4). Without `openingGoal` both stay as now (D-06-32).

### Form

The plan form of US-06-02-web with the checks of US-06-04/05-web, unchanged: `plannedAttentionSchema`
on `weeklyPlanVectors` (US-06-02-api Shared vectors; ADR-004), 1–5 Goals (`MAX_PLAN_GOALS`), total
≤ 100, Needs Review under 100, Confirm `aria-disabled` while blocked, Expected from
`GET /api/focus/expected-attention` never filling the field (WF-AC-34). Reopened step 2:
`updateGoalSchema` of Edit Goal (BR-008: Deadline not before today when set or changed).

### Confirm outcomes (step 3; `usePlanForm`, `postConfirmPlan`)

| Outcome | Shown | Then |
| --- | --- | --- |
| `201` (`confirmed`) | Saving on the button; no toast | leave guard off, `replace` → Dashboard |
| `409 stale_write` (`plan_exists`) | warning toast `focus.plan.form.planExists` + `onboarding.weeklyFocus.planExistsText` | `replace` → Dashboard |
| `409` Goal refusal (`goals_refused`) | row marked, status line "can no longer be planned", focus on the first refused row | stays; no re-read (C5) |
| `week_in_past` / `…beyond…` / `week_finalized` | destructive toast `saveFailed` + `weekRefused.*` | stays |
| network, `5xx`, unknown (`failed`) | destructive toast `saveFailed` / `saveFailedText`; values kept | stays; no retry (ADR-016 §6) |
| `401` session ended | — | sign-in redirect (existing hook) |

### Reopened step 2 outcomes (`useEditGoalForm` with `onSaved`)

| Outcome | Then |
| --- | --- |
| unchanged submit | no request; mark `goalStepHref(l,p,g)`, push step 3 |
| `updated` | same, after one `PATCH` with the read `version` |
| `stale` | conflict `Banner`, re-read; the gate applies again (Completed or archived → Dashboard) |
| `archived` (goal / project) | warning toast `goals.edit.goalArchivedNotSaved` / `projectArchivedNotSaved`, `replace` → Dashboard |
| `field_errors`, `unexpected` | as Edit Goal: field messages / destructive toast `errors.unexpected` |

### UI states

| State (UI-17 / UI-16) | Shows |
| --- | --- |
| Loading | static frame + `WizardFormFallback` |
| Default | week line, one row, empty field focused, `noGoalsLeftHint` when no other eligible Goal, handle disabled, Confirm `aria-disabled` with "Enter the planned attention…" |
| Allocation 100% / Needs Review / Invalid value | the form's status line and field message, unchanged |
| No goals | row removed: Goal offered again in Add a goal, Confirm `aria-disabled` |
| Saving | Confirm loading; Back and Skip Setup stay links and, the form being changed, ask first |
| Save failed | Confirm outcomes table |
| Goal refused, row removed | the Goal is offered again (no re-read, C5); re-added it is a plain row and a new Confirm is refused again |
| Load error | `WizardLoadError` with Try again |
| Skip / Back · unsaved | `UnsavedChangesDialog` (Stay on Page / Discard Changes); Discard follows the link |
| Reopened step 2 | header "Review your first goal", Edit Goal fields, Back · Save and Continue |

### Design

UI-17 Default…Back · unsaved and UI-16 Edit · after Back / Edit · saving; README → EPIC-06 →
Onboarding wizard (Back left in place of Cancel, Confirm and Finish, not reopened after Confirm),
Plan form, Validation, No success notification; Messages (toast on failure only). App shell: the
wizard frame, no sidebar (BRD D17, FR-045). Week line: `-mt-3 inline-flex items-center gap-2 text-sm
text-muted-foreground`, range `numeric font-medium text-foreground` (mockup); no new token or class.
No "up to 3" limit (ONB-05). Tokens and light theme only (NFR-007). The frame and progress
indicator are reused (UI-AC-08); one story per step (D-01-01). Copy comes from the mockups where
the documents are silent (README → Precedence). The week is read from `GET /weeks/today`, never
computed (ADR-014 Web).

### Strings (new; everything else reused; `en` + `uk`, BR-032)

| Key (`onboarding.`) | en | uk |
| --- | --- | --- |
| `weeklyFocus.pageTitle` | Set your weekly focus · Archipelago | Задайте свій тижневий фокус · Archipelago |
| `weeklyFocus.heading` | Set your weekly focus | Задайте свій тижневий фокус |
| `weeklyFocus.subtitle` | Decide how much of your attention this goal gets this week. | Визначте, скільки уваги отримає ця ціль цього тижня. |
| `weeklyFocus.week` | This week: {range} | Цей тиждень: {range} |
| `weeklyFocus.confirm` | Confirm and Finish | Підтвердити й завершити |
| `weeklyFocus.noGoalsLeft` | This is your only goal so far. You can add more goals to the plan later in Weekly Focus. | Поки що це ваша єдина ціль. Додати інші цілі до плану можна пізніше в «Тижневому фокусі». |
| `weeklyFocus.planExistsText` | It was confirmed elsewhere, so your numbers weren't saved. | Його підтвердили в іншому місці, тому ваші числа не збережено. |
| `goal.reviewPageTitle` | Review your first goal · Archipelago | Перегляньте свою першу ціль · Archipelago |
| `goal.reviewHeading` | Review your first goal | Перегляньте свою першу ціль |
| `goal.reviewSubtitle` | Your goal is saved. Change anything you need, then continue. | Вашу ціль збережено. Змініть, що потрібно, і продовжуйте. |

Reused: `onboarding.back`, `saveAndContinue`, `skipSetup`; `focus.plan.form.*` (incl. `saveFailed`,
`saveFailedText`, `planExists`); `focus.page.loadError`; `goals.details.loadError`; `goals.edit.*`;
`unsavedChanges.*`.

### BFF and data

| Call | Where | Errors |
| --- | --- | --- |
| `GET /weeks/today` (`requireTodayWeek`) | step 3 gate (server) | session → redirect; else Load error |
| `GET /focus/plans/{week}` (`requireWeeklyPlan`) | step 3 gate | same |
| `GET /focus/eligible-goals` (`requireEligibleGoals`) | step 3 gate | same |
| `GET /goals/{id}` (`requireWizardGoal`) + today | reopened step 2 gate | `forbidden`, `goal_not_found`, `validation_failed` → Dashboard |
| `POST /api/focus/plans/[week]` (existing BFF) | Confirm, `version: 0` | Confirm outcomes table |
| `PATCH /api/goals/[id]` (existing BFF) | Save and Continue | Reopened step 2 outcomes table |
| `GET /api/focus/expected-attention` (existing) | Expected column | "Expected: not available" |

No new route handler, adapter endpoint or session effect.

### Accessibility

| Item | Decision |
| --- | --- |
| Keyboard | Tab order follows the visual order (NFR-005); Enter per FR-051 and the form's existing handling |
| Table name | `aria-labelledby` = step-3 `h1` id (NFR-005 Tables) |
| Focus | opening field on mount; first refused row after a Goal refusal; dialogs per NFR-005 |
| Not color | status line and refused rows carry text and icon |
| 320 px | no horizontal page scroll; the row stacks below `sm` (README Plan form; NFR-006) |

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 gate order: missing/repeated id; plan exists; Goal not eligible; Goal of another Project | component (server gate) | `redirect` to `/<l>/dashboard` with `replace`, and no read for a bad id |
| AC-1 failed read (today, plan, eligible) | component (server gate) | `WizardLoadError` with the weekly-plan texts; Try again present |
| AC-1 Default | component | week line text, one row named after `g`, empty field focused, wizard hint, Confirm and Finish `aria-disabled`, table named by the `h1` |
| AC-1 page frame and title | component (page) | progress at step 3, one `h1` with the id, gate in Suspense, query not awaited, title en/uk |
| AC-2 `201` | component | one `POST` `{version:0, goals:[{goalId:g, plannedAttention:n}]}`, then `router.replace` Dashboard, no push, no toast |
| AC-2 `409 stale_write` | component | warning toast with `planExists` + wizard text, then `replace` Dashboard |
| AC-3 Goal refusal / week refusal / failure | component | row marked, no `router.refresh`, no navigation / week toast / failure toast, value kept, one request |
| AC-4 untouched vs changed (number, removed, added row) | hook | dirty false for the opening and after emptying; true otherwise |
| AC-4 Back and Skip Setup on step 3 | component | Back's href is `goalStepHref(l,p,g)` with both ids; untouched: each link is followed with no dialog; changed: Unsaved Changes first, Stay on Page keeps the step, Discard follows the link; no `POST /api/focus/plans/[week]` in any case |
| `PlanForm` without wizard props | existing `week-tab-gate/plan-form.spec.tsx` (moves with it) | unchanged, e.g. "calls onCancel once, with no request and no toast (AC-6)", "focuses Add a goal when the removed row was the last one (AC-1)" |
| AC-5 reopened header, fields, action order | component | "Review your first goal" en/uk, Project as text, no Progress, Back first → `projectStepHref(l,p,g)` |
| AC-5 unchanged / changed submit | component | no request vs one `PATCH` with `version`; then `replaceState` on `goalStepHref(l,p,g)` and one push to step 3 |
| AC-5/AC-6 step 2 gate: invalid `goal` → Dashboard; missing `project` with `goal` → Dashboard; `goal` id reads Goal + today, not Active Projects; failed read | component (server gate) | `redirect` `replace` / the reads called / `WizardLoadError` with the goal texts |
| AC-5 reopened Back and Skip Setup, untouched vs changed | component | plain link vs Unsaved Changes; Discard follows the link with no request |
| AC-5 step 2 title by query | unit | `firstGoalTitle` gives the review title with a `goal` id |
| AC-6 stale / archived | component | banner + re-read, no push / warning toast + `replace` Dashboard |
| AC-6 `requireWizardGoal`: archived, Completed, Project archived, other Project, 403, 404, 400, 5xx | unit | Dashboard `replace` for each, `null` for 5xx, session redirect |
| `EditGoalForm` without wizard props | existing `edit-goal-gate/edit-goal-form.spec.tsx` (moves with it) | unchanged, e.g. "shows the archived warning toast and lands on Details for a 409 goal_archived (AC-4)", "sends the typed values with the version, then lands on Details (AC-2)" |
| AC-7 hrefs | unit | `projectStepHref` / `welcomeHref` add an encoded `goal` only when given |
| AC-7 step 1 reopened and Welcome | component | Back → `welcomeHref(l,p,g)`; save marks `projectStepHref(l,p,g)` and pushes `goalStepHref(l,p,g)`; Create First Project link carries `goal`; malformed `goal` dropped |
| `listEligibleGoals` `projectId` | unit | mapped items carry `projectId` |
| AC-2 browser Back from the Dashboard after Confirm | manual, deferred | lands on reopened step 2, never on step 3 |
| AC-4 browser Back / tab close on step 3 with a number | manual, deferred | Unsaved Changes / browser confirmation |
| 320 px step 3 and reopened step 2 | manual, deferred | no horizontal page scroll |

## Open points

- Step 1 and Welcome drop a `goal` that is not one non-empty value instead of redirecting (C2:
  only step 2 checks it); step 2 then opens its create form for such a hand-edited URL.
- After Discard on Back during Saving, a `201` may still land; the step is already gone and the
  plan stays stored (ONB-03 independent commits). PLANNING checks that no navigation follows from
  the unmounted hook.
- The parts that move with `PlanForm` and `EditGoalForm` are listed by PLANNING from their
  importers (§8).
- C5 keeps `eligibleGoals` as read: a refused Goal, once removed, is offered again, and a re-added
  row is refused again on Confirm. Nothing new is built for it; the human may want to know.
- `onboarding.weeklyFocus.planExistsText` has no mockup copy: proposed wording under C1.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 (blocking) | Components → `weekly-focus-step.tsx` names Back's target (`goalStepHref(l,p,g)`) and Skip Setup's link; Tests splits the AC-4 row: the dirty rule (hook) and a step-3 component row asserting Back's href, no dialog when untouched, Unsaved Changes when changed, Discard following the link, and no `POST` to the plan BFF in any case |
| F2 (non-blocking) | unchanged: a new Workspace reaches step 3 with one Goal (D-01-23 direct visits are hand-edited URLs); left to the human per the review |
| F3 (non-blocking) | unchanged: the review asks for no change |
