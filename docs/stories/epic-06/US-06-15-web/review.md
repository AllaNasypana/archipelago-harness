---
artifact_type: review
story: US-06-15-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T20:22:40Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-06/US-06-15-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-15-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/tests.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-15-web/implementation.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-02-api/spec.md, version: 2 }
verdict: PASS
---

# US-06-15-web — Review

## Verdict

PASS — rerun on `implementation.md` v3: F1 resolved, checks green, every AC covered, no blocking finding.

Previous round: F1 **resolved** — `day-total-warning.tsx:15` uses `notice-line-icon text-warning` (§9), `.warning-icon` holds only the two `.hint-line` icons and its comment says so.

## Checks

| Command | Exit | Result |
| --- | --- | --- |
| `pnpm db:up` | 0 | postgres, mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | generated |
| `pnpm --filter @archipelago/web prisma:generate` | 0 | generated |
| `pnpm format:check` | 0 | all files formatted |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (11 cached, web build re-run); web 740 files / 13807 tests, api 166 / 3732; lint 0 errors, 3 warnings, none in a file of the diff (`priority-field`, `edit-goal.spec`, `edit-project.spec`) |
| `pnpm --filter @archipelago/web test:int` | 0 | 22 files, 379 tests |
| `node scripts/pattern-check.mjs 0445f23` | 0 | nothing found (45 files) |

Test hashes (re-checked): all 15 files of `tests.md` match. Changed test files outside it: `plan-form/index.spec.tsx`, `edit-goal-form/index.spec.tsx`, `goal-state-badge/index.spec.tsx` (move: self import only, plus `projectId` in fixtures) and seven specs with `projectId: 'project-1'` added to `EligibleGoal` fixtures. All listed under `implementation.md` → Test repairs, technical, no expectation changed.

## AC coverage

| AC | Test | Passing |
| --- | --- | --- |
| AC-1 | `weekly-focus-step-gate/index.spec.tsx` (gate order, failed reads), `weekly-focus-step.spec.tsx` (week line, one row, focus, hint, no "up to 3", table name), `weekly-focus/page.spec.tsx`, `list-eligible-goals.spec.ts` | yes |
| AC-2 | `weekly-focus-step.spec.tsx` — 201 one POST `version: 0`, `replace` Dashboard, no toast; 409 `stale_write` wizard toast + `replace` | yes |
| AC-3 | same — Goal refusal (row marked, no refresh, no navigation, offered again after removal), week refusal, 5xx and network toasts, one request | yes |
| AC-4 | same (Back / Skip Setup untouched, emptied again, number, removed, added row; Stay; Discard; late 201 after unmount) + `is-opening-goal-only.spec.ts` | yes |
| AC-5 | `review-goal-step.spec.tsx`, `first-goal-step-gate/index.spec.tsx`, `goal/page.spec.tsx`, `first-goal-title.spec.ts` | yes |
| AC-6 | `review-goal-step.spec.tsx` (stale banner + re-read, archived toast + Dashboard), `require-wizard-goal.spec.ts`, step-2 gate spec | yes |
| AC-7 | `wizard-hrefs.spec.ts`, `wizard-project-param.spec.ts`, `review-project-step.spec.tsx`, `first-project-step-gate/index.spec.tsx`, `create-first-project-link/index.spec.tsx` | yes |
| Regression | moved `plan-form/index.spec.tsx`, `edit-goal-form/index.spec.tsx` unchanged in their cases | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| --- | --- | --- | --- | --- | --- |
| F1 | resolved | Patterns §9 | `contribution-form-view/day-total-warning.tsx:15`, `styles/components.css:140-143` | Notice-line icon used `.warning-icon` | Done in v3 |
| N1 | non-blocking | Patterns §10 | `onboarding/components/weekly-focus-step-gate/weekly-focus-step.tsx:22` | `text.week.split('{range}')` keeps only the text before `{range}` and does not use `formatMessage` (§10). It is the only such split in `apps/web`. It is correct for en/uk today, but a translation with text after `{range}` would lose that text without any warning | Owner's choice: (a) keep it; (b) two keys (`weekLabel` + the range); (c) a shared i18n helper that returns the parts of a message around a placeholder, for styled values. (b) or (c) only through a story or rule |
| N2 | non-blocking | Readability | `onboarding/components/first-goal-step-gate/index.tsx:30-38` | `isReview` and the next `if (goalParam.kind === 'id')` test the same thing | Optional: branch once |

Boundaries, security and data: no new BFF handler, no session or cookie change, data comes only from existing server-only reads and BFF calls. `requireWizardGoal` is `server-only` and sends a foreign, unknown or malformed id to the Dashboard. `focus/client.ts` and `goals/client.ts` export client forms only, and build passes. Concurrency: a double Confirm is stopped by `isLocked`. A plan made elsewhere is a handled `409` that leads to the Dashboard. Save on reopened step 2 sends the read `version` and gets `stale_write` with a re-read and no retry. A `201` that lands after Discard does not navigate (`isShown`, tested). Reads: step 3 makes one today read, then the plan read and the paged eligible Goals in parallel. Step 2 reads one Goal and today, one read fewer than before. Next.js: `redirect` with `RedirectType.replace`, `useRouter().replace`, `generateMetadata` and `page` `searchParams` all exist in `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/`.

## Promote

- **P1** — `apps/web/docs/patterns/09-styles.md`, the `.hint-line` bullet (US-04-12-web). Replace "the icon keeps `mt-0.5 size-4 shrink-0`." with: "the icon keeps `mt-0.5 size-4 shrink-0`; a warning icon there uses `.warning-icon` (`components.css`: the same set plus `text-warning`). (US-06-15-web)". No new index line.
- **Module map** — `docs/architecture/module-map.md`, replace the `onboarding` row in full:

| `onboarding` | Optional onboarding wizard under `(onboarding)/onboarding/`: `WizardFrame` (wide `AuthFrame` with the logo, Skip Setup as a `GuardedLink` to the Dashboard, language toggle), `WizardProgress` (three steps, `aria-current`); step 1 `/onboarding/project` reuses `CreateProjectForm` and, with `?project=<id>`, `EditProjectForm` ("Review your first project") through `@/features/projects/client`; step 2 `/onboarding/goal?project=<id>` reuses `CreateGoalForm` and, with `&goal=<id>`, `EditGoalForm` ("Review your first goal") through `@/features/goals/client`; step 3 `/onboarding/weekly-focus?project=<id>&goal=<id>` reuses `PlanForm` through `@/features/focus/client` (wizard props: the Goal as one row with an empty field, Back, Confirm and Finish) for the api's current week; Confirm replaces the step with the Dashboard and a week with a plan leaves to it, so step 3 is never reopened; reopened steps save with no request when unchanged; each step marks its own entry with the saved ids (`markEntryForReload`) before it pushes the next, and step 1 and Welcome carry `goal`, so Back reopens a saved record as its edit form and no second record is created; an unusable `project` or `goal` (unknown, foreign, malformed, archived, Completed, other Project) leaves to the Dashboard, a failed read shows Load error with Try again; no onboarding state (D-01-09, D-01-23, D-06-05 (c), D-06-35, D-06-36, US-06-13-web, US-06-14-web, US-06-15-web) | delivered | EPIC-06 |

## For the human

- Deferred to the epic's verification pass: 3 check(s), `tests.md` → Deferred manual checks.
- Diff hot spots: `PlanFormProps` (`focus/types.ts`) now has a wizard branch, and `onCancel` is required only without `backAction`. `useEditGoalForm` (`onSaved`: no `PATCH` when unchanged; `archivedHref`). `useWeeklyFocusStep` ignores a late `201`, but the `plan_exists` toast of a late `409` would still show after the step was left (harmless).
- Spec open points carried as specified: a refused Goal, once removed, is offered again and refused again on Confirm (C5). A malformed `goal` on step 1 or Welcome is dropped, and step 2 then opens its create form. `onboarding.weeklyFocus.planExistsText` is proposed copy with no mockup.
- N1 needs your choice of option.
