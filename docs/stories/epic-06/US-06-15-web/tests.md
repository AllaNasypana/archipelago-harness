---
artifact_type: test_report
story: US-06-15-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T20:06:42Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
---

# US-06-15-web — Tests

Paths are under `apps/web/src/`. Every new case runs in en and uk where it checks text.

## Tests

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1 | `features/onboarding/components/weekly-focus-step-gate/index.spec.tsx` | reads week, plan, eligible Goals; renders step; bad or repeated `project`/`goal`, plan exists, Goal not eligible or of another Project → Dashboard `replace`, no read; failed reads → `WizardLoadError` with weekly-plan texts | component (server gate) |
| AC-1 | `…/weekly-focus-step-gate/weekly-focus-step.spec.tsx` | week line from `formatCalendarRange`; one row, empty focused field, table named by the `h1` id; Confirm and Finish aria-disabled; no Cancel, no "up to 3"; only-goal hint; Add a goal lists the other Goals | component |
| AC-1 | `app/[locale]/(onboarding)/onboarding/weekly-focus/page.spec.tsx` | step 3 indicator, one `h1` with the id, Suspense + fallback, query not awaited, static title, unknown locale | component (page) |
| AC-2 | `…/weekly-focus-step.spec.tsx` | `201`: one POST `{version:0, goals}`, Saving, `replace` Dashboard, no push, no toast; `409 stale_write`: warning toast with wizard text, `replace` | component |
| AC-3 | same | Goal refusal: row marked, value kept, focus, no refresh, no navigation, one request; refused Goal offered again after removal; `422 week_in_past` toast; `500` and network toast, one request | component |
| AC-4 | same | Back href; Back and Skip Setup: untouched / emptied again → no dialog; number, removed row, added row → Unsaved Changes; Stay keeps; Discard pushes the href; no request; `201` landing after Discard and unmount does not `replace` | component |
| AC-4 | `features/focus/utils/is-opening-goal-only.spec.ts` | the untouched rule (7 cases) | unit |
| AC-5 | `features/onboarding/components/first-goal-step-gate/review-goal-step.spec.tsx` | saved values, Project text, no Progress, Back first / Save and Continue last; unchanged: no request, `replaceState`, one push; changed: one PATCH with version, same; Back and Skip Setup untouched vs changed | component |
| AC-5, AC-6 | `…/first-goal-step-gate/index.spec.tsx` (update) | headings/subtitle now in the gate; create cases kept; invalid `goal`, `goal` without `project` → Dashboard; id reads Goal + today, not Active Projects; failed read → `WizardLoadError` with goal texts | component (server gate) |
| AC-5 | `app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx` (update) | page renders no heading; title review vs create by `goal` | component (page) |
| AC-5 | `features/onboarding/utils/first-goal-title.spec.ts` | review title for an id, create title otherwise | unit |
| AC-6 | same `review-goal-step.spec.tsx` | `stale_write`: banner, one refresh, new version next; `goal_archived` / `project_archived`: warning toast, `replace` Dashboard | component |
| AC-6 | `features/onboarding/utils/require-wizard-goal.spec.ts` | archived, Completed, Project archived, other Project, 403, 404, 400 → Dashboard; session end propagates; 5xx/429 → `null`; Active Goal returned | unit |
| AC-7 | `features/onboarding/utils/wizard-hrefs.spec.ts`, `wizard-project-param.spec.ts` (update) | `goal` added, encoded, only when given; `wizardGoalParam` none / id / empty / repeated | unit |
| AC-7 | `…/first-project-step-gate/review-project-step.spec.tsx`, `index.spec.tsx`, `create-first-project-link/index.spec.tsx` (update) | Back → Welcome with `goal`; save marks step 1 and pushes step 2 with `goal`; gate passes `goalId`; link carries `goal`; malformed `goal` dropped | component |
| AC-1 | `lib/api/list-eligible-goals.spec.ts` (update) | items carry `projectId`; a project without a string id fails the page | unit |

Unchanged and untouched here (plan: moved by IMPLEMENTATION, setup only): `plan-form.spec.tsx` and `edit-goal-form.spec.tsx` with their moves, and the `projectId` on existing `EligibleGoal` fixtures.

## Stubs

All throw `not implemented` unless noted; IMPLEMENTATION fills or replaces them.

- `features/onboarding/components/weekly-focus-step-gate/{index,weekly-focus-step}.tsx` — props `{locale, searchParams}` and `{week, eligibleGoals, goal: EligibleGoal}` (the Goal is the opening row; `goal.projectId` gives Back's `project`).
- `features/onboarding/components/first-goal-step-gate/review-goal-step.tsx` (`{goal, today}`), `components/wizard-load-error/index.tsx` (`{text}`).
- `features/onboarding/hooks/{use-weekly-focus-step,use-review-goal-step}.ts`.
- `features/onboarding/utils/{first-goal-title,require-wizard-goal}.ts`, `wizardGoalParam` in `wizard-project-param.ts`.
- `features/onboarding/constants.ts` (real value), `features/focus/utils/is-opening-goal-only.ts`.
- `app/[locale]/(onboarding)/onboarding/weekly-focus/page.tsx`.
- Compile-only edits, no behaviour: `goalId?` parameter (unused) of `projectStepHref` and `welcomeHref`, `goalId?` prop type of `ReviewProjectStep`, new exports in `features/onboarding/index.ts` and `features/focus/index.ts` (`requireEligibleGoals`, `requireWeeklyPlan`).

## Red run

`pnpm --filter @archipelago/web exec vitest run` (whole suite, 13807 tests): exit 1, 198 failed, no failure outside the files below.

- `is-opening-goal-only` 7, `first-goal-title` 8, `wizard-project-param` 7, `require-wizard-goal` 26, `weekly-focus/page` 9: stub call (`not implemented`), or the `NEXT_REDIRECT` / `NEXT_NOT_FOUND` expectation met by the stub error.
- `weekly-focus-step-gate/index` 30, `weekly-focus-step` 51, `review-goal-step` 26: stub call.
- `wizard-hrefs` 4: `goal` missing from the href (expected → received).
- `list-eligible-goals` 4: no `projectId` in the mapped items; a project without a string id is accepted.
- `first-goal-step-gate/index` 12: no header in the gate; an invalid `goal` does not redirect; no Goal read, no `WizardLoadError`.
- `goal/page` 4: the page still renders the `h1`; title ignores `goal`.
- `review-project-step` 6, `first-project-step-gate/index` 2, `create-first-project-link` 2: `goal` not carried (href, push, `goalId`).

Checks: `pnpm --filter @archipelago/web typecheck` exit 0; `lint` 0 errors, no warning in my files (3 older warnings elsewhere); `node scripts/pattern-check.mjs --gate` 0 lines; `component-folders.spec.ts` and `server-entries.spec.ts` pass.

## Green on entry

New cases that pass now because current code already does it; they guard that the change keeps it: `create-first-project-link` "drops an empty / a repeated goal" (4), `first-project-step-gate/index` "an empty / a repeated goal, dropped" (4).

## Notes for IMPLEMENTATION

- `weekly-focus-step.spec` and `review-goal-step.spec` stop at the stub, so their selectors are unproven against real markup (a name, role or class the spec fixes is not a "technical" repair; anything else may be).
- The AC-4 dirty rule is a util (plan), not a hook as spec Tests says; the component rows prove the guard it feeds.
- The unmount case expects `useWeeklyFocusStep` to ignore a `201` that lands after the step unmounted (plan → Impact, Unmount).

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| -- | ----- | -------- | ------------------- |
| AC-2 | Fresh Workspace: finish steps 1–3 with a number, press Confirm and Finish, on the Dashboard press the browser Back | Lands on step 2 "Review your first goal" with the saved Goal, never on step 3 | Screenshot of the page and its URL after Back |
| AC-4 | On step 3 enter a number, press the browser Back; repeat with a tab close or reload | Unsaved Changes dialog (Back) / the browser's leave confirmation (close, reload); Stay on Page keeps the number | Screenshot of each prompt |
| AC-1, AC-5 | Open step 3 and reopened step 2 at a 320 px viewport (en and uk) | No horizontal page scroll; the plan row stacks | Screenshot of each step at 320 px |

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx` | 41d8be2823a9044c910c802f025d0c4abcca453bb41bfa61b4d13b02191d20ef |
| `features/onboarding/components/create-first-project-link/index.spec.tsx` | 386adc72608511129b772f98b150ec199e3f25c1af096189bab0649591b4b4bf |
| `features/onboarding/components/first-goal-step-gate/index.spec.tsx` | 9b9c195f529ac0367eb085a82a285d2b66d8f24e39b18ff28c5fe744208bc0f6 |
| `features/onboarding/components/first-project-step-gate/index.spec.tsx` | c7b91b85a44e293dd86b477bc5246382b2a6a46d88b96b0e148e465dc130ccaa |
| `features/onboarding/components/first-project-step-gate/review-project-step.spec.tsx` | 08e5e13a240972fb4adc6e7c4a85dc569ae1a65e33b5867e5c12251243fcb56e |
| `features/onboarding/utils/wizard-hrefs.spec.ts` | 828964e272ae88bf0a64f6a7788469341dc5f237ceab60d2ff9b9f86c8ca2ba1 |
| `features/onboarding/utils/wizard-project-param.spec.ts` | e1017a6d13748729157050b40a1b372e0a58ce0128aba9f0b29722700405dc40 |
| `lib/api/list-eligible-goals.spec.ts` | d85c1549f0f240d64c788f7a54f761d9cac09aa7fbd3d7eb3a188755dc072dab |
| `app/[locale]/(onboarding)/onboarding/weekly-focus/page.spec.tsx` | 0ac645ac761e10c75627a5dcaf84590b086f08c63dfe90cf7b6db10d54547f3b |
| `features/focus/utils/is-opening-goal-only.spec.ts` | d33dfefcaaf1ff561e4835a599c2f1d989133aae1b4d1c66ec395191c8e50b28 |
| `features/onboarding/components/first-goal-step-gate/review-goal-step.spec.tsx` | 8dd8f8be3cc032287d4c230300f3111afb5f80188d97e7c278b0ef4c60c759f7 |
| `features/onboarding/components/weekly-focus-step-gate/index.spec.tsx` | d26a4d49cd605707ee58decef961e1edf17fa9d21c4c6de4ad1546e7e2b4604f |
| `features/onboarding/components/weekly-focus-step-gate/weekly-focus-step.spec.tsx` | 514c8f1018a4c2d9163dfde9687bee9b3653ca91eae127d4aa31ccdc3e23236a |
| `features/onboarding/utils/first-goal-title.spec.ts` | 106911edd93a467e2740bf0ecf6b1ee2b574bca3cd1797cdab6dbf7ba0ee0d28 |
| `features/onboarding/utils/require-wizard-goal.spec.ts` | c9a8f8fbaee93d465a75e00d21c6c6ff96a8635adcfd5e5b5b553d2e1cf26be3 |
