---
artifact_type: implementation_plan
story: US-06-14-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-20T18:58:15Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/context.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/spec-review.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
---

# US-06-14-web — Plan

## Approach

Both EPIC forms are reused through optional props whose defaults keep today's behaviour (Create
Goal: `backAction`, `submitLabels`, `isNameFocusedOnOpen`; Edit Project adds `onSaved`,
`archivedHref`). Two server gates read and redirect; thin client steps and three hooks navigate.
A query parser, an href util and one history util keep ids and entries in one place. No api, BFF,
schema or new class. The D-06-35 open point is settled in Decisions D1.

## Changes

| # | File (create / modify; under `apps/web/src`) | What and why | AC |
| - | - | - | - |
| 1 | `features/i18n/messages/en.json`, `uk.json` (modify) | Spec → Strings: move `onboarding.project.continue` to `onboarding.continue`; add the new keys | 1, 4 |
| 2 | `features/onboarding/types.ts` (modify) | `WizardProjectParam = { kind: 'none' } \| { kind: 'invalid' } \| { kind: 'id'; id: string }` | 7 |
| 3 | `onboarding/utils/wizard-project-param.ts` | `wizardProjectParam(query): WizardProjectParam`; Zod `.catch` (§4); spec → `project` query | 7 |
| 4 | `onboarding/utils/wizard-hrefs.ts` | Ids `encodeURIComponent`ed: `projectStepHref(locale, id?)`, `goalStepHref(locale, projectId, goalId?)`, `weeklyFocusHref(locale, projectId, goalId)`, `welcomeHref(locale, projectId?)`; one home for hooks, back links, link | 2–5 |
| 5 | `onboarding/utils/first-project-title.ts` | `firstProjectTitle(messages: Messages, query): string`: id → review title, else create title | 4 |
| 6 | `onboarding/utils/mark-entry-for-reload.ts` | `markEntryForReload(href: string): void`: `window.history.replaceState({ _N: true }, '', href)` (Decisions D1; §13 exception) | 3, 4 |
| 7 | `onboarding/utils/require-wizard-project.ts` | `'server-only'`; `requireWizardProject(locale, id): Promise<Project \| null>` over `React.cache(getProject)` (`lib/api`): ok active → Project; archived, `forbidden`, `project_not_found`, `validation_failed` → `redirect(dashboard, RedirectType.replace)`; session codes → `redirectIfSessionEnded`; else `null` | 7 |
| 8 | `projects/hooks/use-edit-project-form.ts` (modify) | Args gain `onSaved?: () => void`, `archivedHref?: string`. With `onSaved`: unchanged submit (`!hasChanges`) sends/validates nothing, `await leave()`, `onSaved()`; `updated` → `await leave()` then `onSaved()` instead of `router.replace(returnHref)`; `archived` → same toast, `leaveFor(archivedHref ?? Details)`. Without `onSaved` byte-for-byte as today | 4, 7 |
| 9 | `projects/components/edit-project-form/index.tsx` (move from `edit-project-gate/edit-project-form.tsx`; two importers, §8) | Props add `backAction?: ReactNode` (replaces Cancel), `submitLabels?: { submit; submitting }` (with it: `ArrowRight`, else `Check`), `onSaved`, `archivedHref` | 4 |
| 10 | `projects/components/edit-project-gate/edit-project.tsx` (modify) | Import `../edit-project-form` | — |
| 11 | `projects/client.ts`, `projects/index.ts` (modify) | `client.ts` adds `EditProjectForm`; `index.ts` adds `ProjectLoadError` | 4, 7 |
| 12 | `goals/hooks/use-create-goal-form.ts` (modify) | Options `isNameFocusedOnOpen?` → `useMountEffect` → `setFocus('name')`; `cancelHref` stays for the default | 1 |
| 13 | `goals/components/create-goal-form/index.tsx` (modify) | Props `backAction?: ReactNode` replaces Cancel, `submitLabels?: { submit; submitting }`, `isNameFocusedOnOpen?`; defaults unchanged | 1, 2 |
| 14 | `goals/components/create-goal-load-error/index.tsx` (move from `create-goal-gate/create-goal-load-error.tsx`, spec → `index.spec.tsx`) | Two importers now (`create-goal-gate`, onboarding gate) | 7 |
| 15 | `goals/client.ts` (create), `goals/index.ts` (modify) | `client.ts`: `CreateGoalForm`; `index.ts` adds `requireActiveProjects`, `CreateGoalLoadError`; `create-goal-gate/index.tsx` import path updated | 1, 7 |
| 16 | `onboarding/hooks/use-first-project-step.ts` (modify) | `handleCreated(project)`: `markEntryForReload(projectStepHref(locale, project.id))` then one `router.push(goalStepHref(locale, project.id))` | 3 |
| 17 | `onboarding/hooks/use-first-goal-step.ts` | `handleCreated(goal)`: `markEntryForReload(goalStepHref(locale, goal.projectId, goal.id))`, then `router.push(weeklyFocusHref(locale, goal.projectId, goal.id))`; `goal.projectId`, never the URL's id | 2, 3 |
| 18 | `onboarding/hooks/use-review-project-step.ts` | `useEditPage(project.version)` + `handleSaved`: `markEntryForReload(projectStepHref(locale, project.id))`, push `goalStepHref(locale, project.id)` (the entry carries stale values and `version` after the step's own save, AC-4 last sentence); returns `{ isStale, onStale, onSubmitStart, focus, handleSaved }` | 4 |
| 19 | `onboarding/components/wizard-back-link/index.tsx` (move from `first-project-step/wizard-back-link.tsx`) | Prop `href: string`; `GuardedLink` as today | 3, 5, 6 |
| 20 | `onboarding/components/wizard-form-fallback/index.tsx` (+ spec) | As `EditProjectFallback` without heading (spec → Components) | 1, 4 |
| 21 | `onboarding/components/first-project-step-gate/first-project-step.tsx` (move from `first-project-step/index.tsx`; spec moves) | `backAction` = `WizardBackLink href=welcomeHref(locale)`; submit label `onboarding.continue` | 3 |
| 22 | `…/first-project-step-gate/review-project-step.tsx` (+ spec) | Client, per spec → Components: stale `Banner`, `EditProjectForm key={project.version}`, `backAction` `WizardBackLink href=welcomeHref(locale, id)`, labels `saveAndContinue` / `projects.edit.submitting`, `archivedHref` dashboard | 4, 5, 7 |
| 23 | `…/first-project-step-gate/index.tsx` (+ spec) | Server gate: awaits `searchParams`, `wizardProjectParam`; none → heading + `FirstProjectStep`; invalid → Dashboard replace; id → `requireWizardProject` → `null` → `ProjectLoadError`, else review heading + `ReviewProjectStep key=id` | 4, 7 |
| 24 | `onboarding/components/first-goal-step-gate/first-goal-step.tsx` (+ spec) | `CreateGoalForm` from `goals/client`: `projects`, `today`, `initialProjectId`, `onCreated`, `isNameFocusedOnOpen`, labels `onboarding.continue` / `goals.form.submitting`, `backAction` = `WizardBackLink href=projectStepHref(locale, id)` | 1, 2, 6 |
| 25 | `…/first-goal-step-gate/index.tsx` (+ spec) | Server gate (Reads table of spec): none / invalid → Dashboard replace; `requireActiveProjects` + `requireToday` in parallel; a `null` → `CreateGoalLoadError`; id not among projects → Dashboard replace; else `FirstGoalStep key=id` | 1, 7 |
| 26 | `onboarding/components/create-first-project-link/index.tsx` (+ spec) | Async server component; `searchParams` prop; `ButtonLink` + `ArrowRight` to `projectStepHref(locale, id)` (id only for `kind: 'id'`) | 5 |
| 27 | `onboarding/index.ts` (modify) | Export `FirstProjectStepGate`, `FirstGoalStepGate`, `WizardFormFallback`, `CreateFirstProjectLink`, `firstProjectTitle`; drop `FirstProjectStep` | — |
| 28 | `app/[locale]/(onboarding)/onboarding/project/page.tsx` (modify) | Title via `firstProjectTitle` (`searchParams` only in `generateMetadata`); gate in `Suspense` with `WizardFormFallback`; `SessionGate` kept; heading moves into the gate | 4, 7 |
| 29 | `app/[locale]/(onboarding)/onboarding/goal/page.tsx` (create, + spec) | `generateMetadata` goal title; `WizardProgress step=2`; static `h1`/subtitle; `FirstGoalStepGate` in `Suspense` with `WizardFormFallback`; `searchParams` passed on, never awaited | 1, 7 |
| 30 | `app/[locale]/(onboarding)/welcome/page.tsx` (modify) | Create First Project becomes `<Suspense fallback={span.skeleton h-10 w-full}><CreateFirstProjectLink …/></Suspense>`; `searchParams` prop passed through | 5 |

## Impact

- Existing tests, **expectation changes** (`update`, TEST_FIRST records them): `first-project-step/index.spec.tsx` case "pushes step 2 with the new id once, with no replace and no toast (AC-3)" (now one `markEntryForReload` before the single push); `onboarding/project/page.spec.tsx` (heading and subtitle no longer in the page, gate in `Suspense`, title by query); `welcome/page.spec.tsx` cases "puts Create First Project, a link to step 1, before Skip for Now (AC-1)", "renders one h1 … two links (AC-1)" and the focus-ring case (the link is now an async child in `Suspense`).
- **Moves with no expectation change** (path and import only; TEST_FIRST moves the file, keeps cases): `edit-project-form.spec.tsx` → `edit-project-form/index.spec.tsx`; `create-goal-load-error.spec.tsx` → `create-goal-load-error/index.spec.tsx`; `first-project-step/index.spec.tsx` → `first-project-step-gate/first-project-step.spec.tsx`.
- **Setup only**: `create-goal-gate/index.spec.tsx` mock path of `CreateGoalLoadError`; `edit-project.spec.tsx` if it mocks the form path.
- Must not change: Edit Project and Create Goal defaults (their form and hook specs stay green); an unchanged Edit without `onSaved` still PATCHes.
- Requests: step 2 = 2 parallel reads + the create; reopened step 1 = 1 read; no new route handler.
- Submit lock and `409 stale_write` remount (ADR-012) are the existing ones; no retry (ADR-016 §6).- Risk: D1 relies on Next internals; the canary spec fails on an upgrade that changes them.

## Patterns

| § | Topic | How the plan follows it (Changes #) |
| - | - | - |
| 01 | React Compiler | No manual memo; hooks hold handlers (16–18) |
| 02 | Proxy | `/onboarding/*` untouched; no proxy change |
| 04 | Zod / query | `.catch` parse of `project` in a util (3) |
| 06 | Suspense | Pages await only `params`; gates and link await `searchParams` in `Suspense`; no `loading.tsx` (23, 25, 26, 28–30) |
| 07 | BFF errors | `project_archived` / `stale` outcomes as today; `showErrorToast` warning (8) |
| 08 | File roles | Each file one role; two-importer components get folders (9, 14, 19); `client.ts` for `CreateGoalForm` (15); window call in a util (6); types in `types.ts` (2) |
| 09 / 09a | Styles, interactive | No new class; `GuardedLink`, `.skeleton` reused (19, 20, 30) |
| 10 / 10a | Localization, forms | en + uk keys (1); `key` restarts a form (22, 24); Name focus once (12) |
| 12 | Tests | One level per case; canary for the history contract |
| 13 | Browser navigation | One `replaceState` outside the table: exception (6), D1 |

## Decisions

- **D1 — D-06-35 mechanism (spec Open point).** `router.replace` then `router.push` loses the replace; plain `replaceState` copies the Next tree into the entry (`app-router.js` `copyNextJsInternalHistoryState`), so Back would restore the hidden create form or a stale `version`. Chosen: `window.history.replaceState({ _N: true }, '', href)`. The patched `replaceState` passes data with `_N` straight to the native call (no tree copied, no `__NA`); on Back `handlePopState` finds a state without `__NA` and runs `window.location.reload()` (`next/dist/client/components/app-router.js`; guide `01-app/01-getting-started/04-linking-and-navigating.md` → Native History API). Back therefore shows the saved Project with its current `version` (AC-3, AC-4). Rejected: `router.replace` + transition (still restores Activity); `PageRereadListener` in `(onboarding)` (widens the story). The use is outside §13's list: named in `implementation.md` → Notes for review and promoted to §13 at acceptance. The leave guard is disarmed (`leave()`) before `onCreated` / `onSaved`, so its sentinel is not on the entry.
- D2 — Redirects: `redirect(…, RedirectType.replace)` (`01-app/03-api-reference/04-functions/redirect.md`). D3 — `generateMetadata` reads `searchParams` on step 1 (`…/generate-metadata.md` → Cache Components). D4 — spec F5 kept; F3 settled by D1 and its canary. No library, ADR or dependency.

## AC → test matrix

| AC | Test level | Test file (`apps/web/src/…`) | Cases (incl. boundaries) |
| - | - | - | - |
| 7 | unit | `features/onboarding/utils/wizard-project-param.spec.ts` | absent → none; `"p-1"` → id; `""`, `["a","b"]` → invalid |
| 2–5 | unit | `…/utils/wizard-hrefs.spec.ts` | each builder en + uk; id with `/`, space, `&` encoded; no id → no query |
| 4 | unit | `…/utils/first-project-title.spec.ts` | id → review (en, uk); none → create |
| 3, 4 | unit | `…/utils/mark-entry-for-reload.spec.ts` | calls `replaceState` with `{ _N: true }`, `''`, href |
| 3, 4 | unit (canary) | `…/utils/next-history-contract.spec.ts` | reads `next/dist/client/components/app-router.js`: `replaceState` patch passes `_N` data through; `handlePopState` reloads a state without `__NA` |
| 7 | unit | `…/utils/require-wizard-project.spec.ts` | Active → Project; archived, `forbidden`, `project_not_found`, `validation_failed` → `redirect` Dashboard replace; `session_expired` → `redirectIfSessionEnded`; `unexpected` → `null` |
| 7 | component | `…/components/first-goal-step-gate/index.spec.tsx` | none / invalid / unknown id / empty list → `redirect`; either read `null` → Load error + Try again; usable id → `FirstGoalStep` with that Project |
| 4, 7 | component | `…/first-project-step-gate/index.spec.tsx` | invalid → Dashboard; id → `ReviewProjectStep`; read `null` → `ProjectLoadError`; none → create heading + step |
| 1, 7 | component (en + uk) | `app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx` | `WizardProgress` 2, `h1` + subtitle, gate in `Suspense` with `WizardFormFallback`, title, unknown locale → `notFound` |
| 4, 7 | component (en + uk) | `update` `…/onboarding/project/page.spec.tsx` | indicator 1, gate in `Suspense`, title by query (review / create), `SessionGate` kept, `notFound` |
| 1 | component (en + uk) | `…/first-goal-step-gate/first-goal-step.spec.tsx` | Project as text, no select; Name focused; no Cancel; Back first with href `…/onboarding/project?project=p-1`, Continue last |
| 1 | unit (hook/component) | `goals/components/create-goal-form/index.spec.tsx` (add) | no focus on mount without `isNameFocusedOnOpen`, Name with it; Cancel + "Create Goal" stay by default |
| 1 | existing | `create-goal-form/index.spec.tsx`, `use-create-goal-form.spec.tsx` | EPIC-03 validation, Tab order, Deadline, keyboard, failures (stay green) |
| 2 | component (en + uk) | `first-goal-step.spec.tsx` (same file) | one `POST /api/goals` with locked `projectId`; "Creating…"; one `router.push` step 3 `?project=p-1&goal=g-1`; no toast |
| 3 | unit (hook) | `…/hooks/use-first-project-step.spec.ts` | mark `…/onboarding/project?project=p-1` before one push `…/onboarding/goal?project=p-1` |
| 3 | unit (hook) | `…/hooks/use-first-goal-step.spec.ts` | mark `…goal?project=p-1&goal=g-1` before push step 3; opened `p-1`, created `{id:g-1, projectId:p-2}` → p-2 in both, `p-1` in neither |
| 4 | component (en + uk) | `…/first-project-step-gate/review-project-step.spec.tsx` | review form with saved values; Back first, "Save and Continue" last, no Check icon; unchanged → no fetch, mark + push step 2; changed → one PATCH with `version`, "Saving…", mark + push, no toast |
| 4 | component | same file | `409 stale_write` → warning Banner, refresh, no push; new `version` after remount |
| 4, 7 | unit (hook) | `projects/hooks/use-edit-project-form.spec.tsx` (add) | with `onSaved`: unchanged → no request, `leave` then `onSaved`; `updated` → `leave` then `onSaved`, no `replace`; `archived` → warning toast, `replace` `archivedHref` (+ stays green without it) |
| 4 | existing | `projects/components/edit-project-form/index.spec.tsx` (moved) | Enter, Ctrl/Cmd+Enter, submit lock |
| 5 | component (en + uk) | `…/components/create-first-project-link/index.spec.tsx` | `?project=p-1` → href with id; none / repeated → no query; encoded id |
| 5 | component | `update` `…/welcome/page.spec.tsx` | link in `Suspense`, fallback `span.skeleton` has no link; Skip for Now unchanged |
| 5 | component | `review-project-step.spec.tsx` | Back href `/<locale>/welcome?project=p-1` |
| 6 | component (en + uk) | `first-goal-step.spec.tsx`, `review-project-step.spec.tsx` (in `WizardFrame` + `LeaveGuardProvider`) | untouched: Skip Setup → Dashboard link, Back target, no dialog, no fetch; changed: dialog; Stay keeps values, no push; Discard → push target, no fetch |
| 6 | existing | `create-goal-form/index.spec.tsx`, `edit-project-form/index.spec.tsx` | language toggle, browser Back with a changed form |
| 6 | unit (hook) | `features/i18n/hooks/use-locale-toggle.spec.tsx` (add) | at `/en/onboarding/goal?project=p-1&goal=g-1` the switch pushes `/uk/…` with the same query |
| 7 | component | `review-project-step.spec.tsx` | `409 project_archived` → warning toast `projects.edit.archivedNotSaved`, `replace` Dashboard |
| 1, 4 | existing | `features/i18n/utils/messages.spec.ts` | en and uk same keys |
| 3, 4 | update | `first-project-step-gate/first-project-step.spec.tsx` (moved from `first-project-step/index.spec.tsx`) | "pushes step 2 with the new id once…": mark before the single push, no toast |
| 3, 4 | manual, deferred | epic verification pass | Browser Back from step 2 shows "Review your first project" with saved values; change Name, Save and Continue, browser Back: new Name, a second save with no conflict Banner; 320 px no horizontal scroll |

## Checks

- `pnpm --filter @archipelago/web prisma:generate`, then `pnpm turbo run lint typecheck test --filter=@archipelago/web`.
- `pnpm --filter @archipelago/web build` (`client.ts` / `server-only` boundaries, `generateMetadata` with `searchParams`).
- `node scripts/pattern-check.mjs --gate`; `pnpm exec prettier --check` on changed files.
