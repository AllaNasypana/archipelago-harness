---
artifact_type: specification
story: US-06-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T18:52:17Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/context.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-14-web/clarification.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
feedback:
  - { at: 2026-12-20T18:48:37Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-06-14-web — Create the first Goal in the onboarding wizard

## Summary

Step 2 (`/<locale>/onboarding/goal?project=<id>`) shows the EPIC-03 Create Goal form with the
Project of step 1 locked, in the US-06-13-web frame; a create opens step 3. Back from step 2
reopens step 1 as the EPIC-02 Edit Project form of the saved Project; Welcome carries the id, so
no second Project is created. Unusable ids lead to the Dashboard.

## Feedback addressed

- **F1** Tests: AC-6 row names the existing leave-guard cases (language toggle, browser Back) of
  both forms; new unit row: the toggle keeps `?project=&goal=`; AC-4 keyboard row.
- **F2** AC-3 and `use-first-goal-step.ts`: step 2's entry uses `goal.projectId`; Tests row
  with differing ids.
- **F4** AC-4: browser Back, also after the step's own save, shows the current values and
  `version`; added to the deferred row and the PLANNING note; the accepting Open point removed.
- **F3** in the PLANNING note. **F5** kept: the heading depends on the mode.

## Acceptance criteria

- **AC-1** Given step 2 with a usable `project`, then the frame shows the indicator at step 2
  (Project done with the check, Goal current), the heading "Set your first goal" with its
  subtitle, and the Create Goal form with that Project as text (not a select), Progress 0%, EPIC-03 fields,
  validation, Deadline calendar (api's today) and Enter rules unchanged;
  the focus starts in Goal name; Back (first) and **Continue** (last) replace Cancel and Create
  Goal. _(ONB-AC-10, ONB-AC-11, ONB-AC-12, GOAL-AC-06, GOAL-AC-10, BR-008, FR-051, UI-16, D-01-09, R2–R5)_
- **AC-2** Given a valid Goal, when Continue is pressed, then it shows "Creating…" and locks, one
  `POST /api/goals` stores the Goal in that Project, and
  `/<locale>/onboarding/weekly-focus?project=<goal.projectId>&goal=<goal.id>` opens by a push,
  with no toast. A failure keeps the step with every value (destructive toast; `409
  goal_name_taken` under Name); `project_archived` keeps the Create Goal behaviour (select of
  the remaining Active Projects, error under Project). A later Skip or leave keeps the Goal.
  _(ONB-AC-13, ONB-AC-14, FR-049, ADR-016 §6, GOAL-AC-08 → D-01-09, C2 (step 2 part), R6, R14)_
- **AC-3** Given a create on step 1, then step 1's history entry becomes
  `/<locale>/onboarding/project?project=<id>` before step 2 is pushed, so browser Back from step
  2 opens the reopened step 1. Back on step 2 is a `GuardedLink` to the same URL. Likewise step
  2's entry becomes `…/onboarding/goal?project=<goal.projectId>&goal=<goal.id>` (the ids of
  AC-2's push, also when `project_archived` moved the Goal to another Project) before step 3 is
  pushed; `goal` is ignored here (read by US-06-15-web). _(D-06-35, A2, FR-007 D42, R7)_
- **AC-4** Given the reopened step 1 (`?project=<id>` of an Active Project), then the indicator is
  at step 1, the heading reads "Review your first project" with its subtitle, and the Edit
  Project form shows the saved values with Back (first) and **Save and Continue** (last).
  Unchanged: Save and Continue sends nothing and pushes `/<locale>/onboarding/goal?project=<id>`.
  Changed: one `PATCH /api/projects/<id>` with the read `version` ("Saving…", locked), then the
  same push, no toast. Field errors, `409 project_name_taken` and failures as Edit Project;
  `409 stale_write` as Edit Project (conflict Banner, re-read, form remounted with the new
  `version`, no retry). Browser Back to the reopened step, also after a save made on that step,
  shows the current saved values and `version`, never the values it showed before. _(FR-007 D42, PRJ-AC-016, PRJ-AC-017, ADR-012 Refusal/Web, ADR-016 §6, R8–R10)_
- **AC-5** Given Back on the reopened step 1, then `/<locale>/welcome?project=<id>` opens; there
  Create First Project links to `/<locale>/onboarding/project?project=<id>`, so the same edit
  form opens again. Welcome stores and checks nothing. _(C1, A1, D-01-23, R12)_
- **AC-6** Given step 2 or the reopened step 1, Skip Setup opens `/<locale>/dashboard` at once
  with an untouched form; Back and Skip Setup with a changed form (also browser Back and the
  language toggle) ask Unsaved Changes first: Stay keeps the values, Discard leaves to the link's
  target with nothing sent. Saved records stay; an unsaved draft is not a record.
  _(ONB-AC-18…22, ONB-AC-24, FR-050, D-02-23, PRJ-AC-043, PRJ-AC-045, R13)_
- **AC-7** Given step 2 with a `project` that is missing, empty, repeated, unknown, of another
  Workspace, malformed or archived, or the reopened step 1 with such a value (other than
  missing), then `/<locale>/dashboard` opens by a replace; a read that fails (5xx, network,
  timeout) shows the Load error with Try again. When Save and Continue is refused with `409
  project_archived`, the warning toast `projects.edit.archivedNotSaved` shows and the Dashboard
  opens. _(D-06-05 (c), D-06-36, C2, PRJ-AC-020, FR-014)_

## Out of scope

| What | Owner / reason |
| --- | --- |
| Step 3 page (Not Found until then) | US-06-15-web (R6) |
| Reading `goal=` (step 2 as Edit Goal, step 1 with `goal=`) | US-06-15-web (D-06-04, R11) |
| README "redirects" sentence | superseded by D-06-05 (c), D-06-36; owner edits it (Drift) |
| Dashboard after skipping, ONB-AC-23, 25…28 | EPIC-07 (D-01-02) |
| Any onboarding state; FR-007 "not offered again" | D-06-05 (c), D-01-23: nothing stored |
| api, BFF, schemas, shared vectors | none (ONB-AC-12, PRJ-AC-017: no new rule) |

## Design — web

### Route

| Path | File | Role |
| --- | --- | --- |
| `/<locale>/onboarding/project` | `app/[locale]/(onboarding)/onboarding/project/page.tsx` (change) | `generateMetadata` reads `params` + `searchParams` and returns `firstProjectTitle(messages, query)` (new util: review title for an `id`, else create); page awaits `resolveLocale(params)` only; `<WizardProgress step={1} />`; `FirstProjectStepGate` in `<Suspense fallback={<WizardFormFallback />}>`; `SessionGate` as now. Heading and subtitle move into the gate (mode-dependent) |
| `/<locale>/onboarding/goal` | `onboarding/goal/page.tsx` (new) | `generateMetadata` title; awaits `resolveLocale(params)`; `<WizardProgress step={2} />`; `h1.page-title` + `p.page-subtitle` (static); `FirstGoalStepGate` in `<Suspense fallback={<WizardFormFallback />}>` |
| `/<locale>/welcome` | `welcome/page.tsx` (change) | Create First Project becomes `CreateFirstProjectLink` in `<Suspense>` (fallback `span.skeleton h-10 w-full`, not a link: an id-less link would open the empty form, AC-5); Skip for Now unchanged |

- `searchParams` is never awaited by a page; gates and `CreateFirstProjectLink` await it inside
  `<Suspense>` (§6); `generateMetadata` with `searchParams` defers to request time
  (`03-api-reference/04-functions/generate-metadata.md` → Cache Components). No `loading.tsx`, no
  `instant` (§6).
- Redirects: `redirect('/<locale>/dashboard', RedirectType.replace)` in the server read
  (`03-api-reference/04-functions/redirect.md`), as `EditProjectGate` does.
- No proxy change: `/onboarding/*` is outside `PUBLIC_PATHS` and `AUTH_PATHS` (`features/auth/constants.ts`).

### `project` query

One pure parser `wizardProjectParam(query)` (`features/onboarding/utils/`, Zod with `.catch`, §4):
key absent → `none`; one non-empty string → `id`; empty or repeated → `invalid`. Step 2:
`none`/`invalid` → Dashboard. Step 1: `none` → create mode (US-06-13-web unchanged),
`invalid` → Dashboard, `id` → read. Welcome: `id` → link with `?project=<encoded id>`, else
`/onboarding/project`. Ids are URL-encoded (`encodeURIComponent`) in every href.

### Reads

| Gate | Reads | Outcome |
| --- | --- | --- |
| `FirstGoalStepGate` | `requireActiveProjects(locale)` and `requireToday(locale)` in parallel (as `CreateGoalGate`) | either `null` → `CreateGoalLoadError`; id not among the Active Projects (unknown, foreign, malformed, archived, none left) → Dashboard; else `FirstGoalStep` |
| `FirstProjectStepGate` (`id`) | `requireWizardProject(locale, id)` (new, `server-only`, over `lib/api/get-project.ts`, `React.cache`) | `archived` status, `forbidden`, `project_not_found`, `validation_failed` → Dashboard; `session_*` → `redirectIfSessionEnded`; other failure → `null` → `ProjectLoadError`; else `ReviewProjectStep` keyed by the id |

Not `requireProject`: it calls `notFound()` / `forbidden()` (`projects/utils/require-project.ts`);
a malformed id returns `400 validation_failed` (`require-project.spec.ts`). Session-ended
redirects come from the reads, so step 2 needs no `SessionGate`.

### Components

Paths under `src/features/`; `onb/` = `onboarding/`.

| File | Role | Content |
| --- | --- | --- |
| `onb/components/first-project-step-gate/index.tsx` | gate (server) | parses `project`; renders heading + subtitle (create or review texts) and the step below |
| `…/first-project-step-gate/first-project-step.tsx` | component (client) | moved from `first-project-step/index.tsx` with its spec (one importer now, §8); `backAction` = `WizardBackLink href=/<locale>/welcome`; submit `onboarding.continue` |
| `…/first-project-step-gate/review-project-step.tsx` | component (client) | `useReviewProjectStep`; stale Banner `projects.edit.stale.*`; `div {...focus}` around `EditProjectForm key={project.version}` with `backAction` = `WizardBackLink` (AC-5), labels `onboarding.saveAndContinue` / `projects.edit.submitting`, `onSaved` → push step 2, `archivedHref` = `/<locale>/dashboard`. No `PageHeader`, no card |
| `onb/components/first-goal-step-gate/index.tsx` | gate (server) | Reads above; `FirstGoalStep` keyed by the project id (§10a) |
| `…/first-goal-step-gate/first-goal-step.tsx` | component (client) | `CreateGoalForm` with `projects`, `today`, `initialProjectId`, `onCreated`, `isNameFocusedOnOpen`, `submitLabels` (`onboarding.continue` / `goals.form.submitting`), `backAction` = `WizardBackLink` to AC-3's URL |
| `onb/components/wizard-back-link/index.tsx` | component (client) | moved from `first-project-step/wizard-back-link.tsx` (two importers, §8); new prop `href` |
| `onb/components/wizard-form-fallback/index.tsx` | component | as `EditProjectFallback`: `aria-busy`, `sr-only` `role="status"` `common.loading`, `.skeleton` rows |
| `onb/components/create-first-project-link/index.tsx` | component (server, async) | awaits `searchParams`; the existing `ButtonLink` + `ArrowRight` |
| `onb/hooks/use-first-project-step.ts` (change) | hook | on create: AC-3 replace, then `router.push` step 2 (mechanism: Open points) |
| `onb/hooks/use-first-goal-step.ts` | hook | `handleCreated(goal)`: AC-3 replace (`goal.projectId`), then push AC-2's step 3 URL |
| `onb/hooks/use-review-project-step.ts` | hook | `useEditPage` + `handleSaved` → `router.push` step 2 |
| `…/utils/wizard-project-param.ts`, `first-project-title.ts`, `require-wizard-project.ts` | util | above |
| `onb/index.ts` | API | the two gates, `WizardFormFallback`, `CreateFirstProjectLink`; not `FirstProjectStep` |
| `projects/components/edit-project-form/index.tsx` (moved from `edit-project-gate/edit-project-form.tsx`, two importers, §8) | component | new optional props, defaults = Edit Project today: `backAction` in Cancel's slot; `submitLabels` (icon `ArrowRight`, mockup `projects.js`; else `Check`); `onSaved`, `archivedHref` passed to the hook |
| `projects/hooks/use-edit-project-form.ts` (change) | hook | with `onSaved`: an unchanged submit (`hasChanges` false) sends nothing, validates nothing, awaits `leave()` and calls `onSaved`; `updated` awaits `leave()` then calls `onSaved` instead of `router.replace(returnHref)`. `archived`: same toast (`showErrorToast`, §7), then `router.replace(archivedHref ?? Details)`. Without `onSaved` unchanged (an unchanged Edit still PATCHes) |
| `projects/client.ts`, `index.ts` | API | `client.ts` adds `EditProjectForm`; `index.ts` adds `ProjectLoadError` |
| `goals/components/create-goal-form/index.tsx`, `hooks/use-create-goal-form.ts` (change) | component, hook | options as `CreateProjectForm` got in US-06-13-web: `backAction` replaces Cancel; `submitLabels`; `isNameFocusedOnOpen` → `useMountEffect` → `setFocus('name')`. Defaults unchanged |
| `goals/components/create-goal-load-error/index.tsx` | component | moved from `create-goal-gate/` (two importers, §8) |
| `goals/client.ts` (new), `index.ts` | API | `client.ts` exports `CreateGoalForm` (`projects/client.ts` precedent); `index.ts` adds `requireActiveProjects`, `CreateGoalLoadError` |

- The language toggle keeps the query (`useLocaleToggle` → `select`: `+ window.location.search`),
  so EN/УКР keeps the step and its id.
- Focus: step 2 Goal name on mount (R4). Reopened step 1: none on open, as Edit Project; Name
  after a conflict remount (`useEditProjectForm` mount effect).
- Both forms arm the leave guard (`useUnsavedChangesGuard`); Back and Skip Setup are
  `GuardedLink`s: AC-6 needs no new wiring.

### Form

Unchanged EPIC-03 Create Goal (`createGoalSchema`, locked Project as `.readonly-field` text) and
EPIC-02 Edit Project (`updateProjectSchema`) forms; no new rule, no shared vectors. Tab order:
fields, Back, submit (locked Project: no stop). Submit lock and Enter rules as today.

### UI states

| State | Shows |
| --- | --- |
| Loading (both steps) | `WizardFormFallback` under the static frame (step 2 also under its heading) |
| Load error | step 2 `CreateGoalLoadError`, step 1 `ProjectLoadError`, each with Try again (`useRetryLoad`) |
| Default, Validation, Saving, Saved, Save failed, archived, stale | AC-1, AC-2, AC-4, AC-7; stale: focus Name after the remount |
| Back · unsaved / Skip Setup · unsaved | `UnsavedChangesDialog`; Stay: values kept, focus back on the link; Discard: link target |
| Session ended | existing redirects |

### Design

- Mockups: context.md → Mockups.
- README → EPIC-06 → Onboarding wizard applied (AC-1, AC-4, AC-6), except its "redirects"
  sentence (Out of scope).
- New tokens or classes: none (frame, `Banner`, `.skeleton`, `buttonVariants` reused). Light
  theme (NFR-007); no sidebar (FR-045).

### Strings

`features/i18n/messages/{en,uk}.json`, real `uk` text (BR-032, C3, mockup copy).

| Key | en | uk |
| --- | --- | --- |
| `onboarding.continue` (moved from `onboarding.project.continue`; both steps use it) | Continue | Продовжити |
| `onboarding.saveAndContinue` | Save and Continue | Зберегти й продовжити |
| `onboarding.project.reviewPageTitle` | Review your first project · Archipelago | Перегляньте свій перший проєкт · Archipelago |
| `onboarding.project.reviewHeading` | Review your first project | Перегляньте свій перший проєкт |
| `onboarding.project.reviewSubtitle` | Your project is saved. Change anything you need, then continue. | Ваш проєкт збережено. Змініть, що потрібно, і продовжуйте. |
| `onboarding.goal.pageTitle` | Set your first goal · Archipelago | Поставте свою першу ціль · Archipelago |
| `onboarding.goal.heading` | Set your first goal | Поставте свою першу ціль |
| `onboarding.goal.subtitle` | A goal gives your project a clear direction and a measurable outcome. | Ціль дає проєкту чіткий напрям і вимірюваний результат. |

Reused: `goals.form.submitting`, `projects.edit.submitting`, `projects.edit.archivedNotSaved`,
`projects.edit.stale.*`, `goals.create.loadError.*`, the project load-error texts,
`common.loading`, `unsavedChanges.*`, `errors.*`, `onboarding.back`.

### BFF and data

- Existing `POST /api/goals` and `PATCH /api/projects/[id]` (`version` in the body), both
  `withSameOrigin`; error mapping unchanged (§7). No new route handler, adapter or session effect.
- No retry (ADR-016 §6, ADR-012). No onboarding state read or written (D-06-05 (c), D-01-23).

### Accessibility

- Keyboard paths per Form; DOM order = visual order (NFR-005); Back first (`.form-actions`,
  `sm:mr-auto`). Dialog focus per `UnsavedChangesDialog`. Banner `role="alert"`.
- 320 px: no horizontal scroll (NFR-006).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| `wizardProjectParam`, `firstProjectTitle` | unit | absent → none; `"p-1"` → id; `""`, `["a","b"]` → invalid; title: id → review, else create (en + uk) |
| `requireWizardProject` | unit | Active → Project; archived, `forbidden`, `project_not_found`, `validation_failed` → `redirect` `/<locale>/dashboard` replace; `session_expired` → `redirectIfSessionEnded`; `unexpected` → `null` |
| AC-7 step 2 gate | component | none / invalid / id not among Active Projects / empty list → `redirect` Dashboard replace; projects or today `null` → Load error "Couldn't load your projects" with Try again; usable id → `FirstGoalStep` with that Project |
| AC-7 step 1 gate | component | invalid → Dashboard; id → `ReviewProjectStep` with the Project; read `null` → project Load error; none → create step and create heading (US-06-13 AC-6 behaviour) |
| AC-1, AC-4 pages | component (en + uk) | step 2: `WizardProgress` step 2, `h1` "Set your first goal", subtitle, gate in `Suspense` with `WizardFormFallback`; `generateMetadata` titles (step 1 by query); unknown locale → `notFound` |
| AC-1 form in step 2 | component (en + uk) | Project as text, no Project select; Goal name focused after mount; no Cancel; Back first with `href` `/<locale>/onboarding/project?project=p-1`, Continue last |
| AC-1 EPIC-03 behaviour | existing | `create-goal-form/index.spec.tsx` "CreateGoalForm validation (AC-2)", "tabs Name to Priority on a locked Project, with no Project stop (AC-1)", "CreateGoalForm Deadline from today (US-04-21-web AC-1, AC-4)", "CreateGoalForm keyboard (AC-4)" |
| CreateGoalForm defaults | existing + unit | Cancel and "Create Goal" stay without the options ("uses the shared form-actions row with Cancel before Submit (AC-1)"); new: no focus on mount without `isNameFocusedOnOpen`, Name with it |
| AC-2 success | component (en + uk) | one `POST /api/goals` with the locked `projectId`; "Creating…" while pending; `router.push` once `/<locale>/onboarding/weekly-focus?project=p-1&goal=g-1`; no toast (ids differ: AC-3 row) |
| AC-2 failures | existing | `use-create-goal-form.spec.tsx` "useCreateGoalForm failures (AC-3)", "useCreateGoalForm duplicate name (AC-3)", "unlocks a locked Project: no lock, the others offered in order, the error, no toast, values kept (AC-4, D-03-38)"; "leaves before onCreated runs (AC-4, AC-5)" |
| AC-3 history | unit (hooks) | step 1: entry replaced with `/<locale>/onboarding/project?project=p-1` before one `router.push` `/<locale>/onboarding/goal?project=p-1`; step 2: entry `…/onboarding/goal?project=p-1&goal=g-1` before the step 3 push |
| AC-3 step 2 ids differ | unit (hook) | step 2 opened with `project=p-1`, created Goal `{ id: g-1, projectId: p-2 }`: entry `…/onboarding/goal?project=p-2&goal=g-1`, push `…/onboarding/weekly-focus?project=p-2&goal=g-1`; `p-1` in neither |
| AC-4 reopened step | component (en + uk) | review heading; saved values; Back first, "Save and Continue" last with no Check icon; unchanged submit → no fetch, `router.push` step 2; changed → one PATCH with `version`, "Saving…", push step 2, no toast |
| AC-4 stale | component | `409 stale_write` → warning Banner, `router.refresh`, no push; after a new `version` the form shows it |
| AC-4 Enter, Ctrl/Cmd+Enter, submit lock | existing | `edit-project-form.spec.tsx` "EditProjectForm keyboard (US-00-14-web AC-1, AC-3, AC-4, AC-6)" |
| AC-4 edit defaults | existing | `use-edit-project-form.spec.tsx` "sends the stored values with the version when nothing was changed (AC-3, C6)", "EditProjectForm submit (AC-3, AC-6)" stay green without `onSaved` |
| AC-4 hook options | unit (hook) | with `onSaved`: unchanged → no request, `leave` then `onSaved`; `updated` → `leave` then `onSaved`, no `replace`; `archived` → warning toast, `replace` `archivedHref` |
| AC-5 Welcome | component (en + uk) | `?project=p-1` → Create First Project `href` `/<locale>/onboarding/project?project=p-1`; none or repeated → `/<locale>/onboarding/project`; an id needing encoding is encoded; fallback has no link |
| AC-5 Back | component | reopened Back `href` `/<locale>/welcome?project=p-1` |
| AC-6 Skip Setup and Back | component (each step in `WizardFrame` + `LeaveGuardProvider`, en + uk) | untouched: links (Dashboard; Back target), no dialog, no fetch; changed: dialog; Stay keeps values, no push; Discard → `router.push` target, no fetch |
| AC-6 language toggle and browser Back with a changed form | existing | `create-goal-form/index.spec.tsx` "asks before %s leaves a changed form, not an untouched one (AC-4)" (row "the language toggle"), "asks on browser Back for a changed form (AC-4)"; `edit-project-form.spec.tsx` "asks before %s leaves a changed form, not an untouched one (AC-1, AC-2)" (row "the language toggle"), "browser Back asks; Discard then runs only the held history.back() (AC-1, AC-3)" |
| AC-6 toggle keeps the step's query | unit (hook) | `use-locale-toggle.spec.tsx`, new case: at `/en/onboarding/goal?project=p-1&goal=g-1`, the switch pushes `/uk/onboarding/goal?project=p-1&goal=g-1` |
| AC-7 archived on Save | component | `409 project_archived` → warning toast "This project was archived, so your changes weren't saved." / uk, `router.replace` `/<locale>/dashboard` |
| Strings parity | existing | `features/i18n/utils/messages.spec.ts` "en and uk have the same keys (AC-5)" |
| Browser Back step 2 → reopened step 1 (AC-3, AC-4); Back · unsaved by browser Back; Tab order; 320 px | manual, deferred | the epic's verification pass: browser Back from step 2 shows "Review your first project" with the saved values (also after a reload); on the reopened step change Name, Save and Continue, then browser Back: the new Name shows, and a second change saves with no conflict Banner (current `version`); no horizontal scroll at 320 px |

## Open points

- **D-06-35 mechanism (PLANNING).** `router.replace` then `router.push` drops the replace
  (`next/dist/client/components/app-router-instance.js`: a new navigate marks the pending action
  `discarded`); `window.history.replaceState` copies the current tree into the entry (`app-router.js`
  `copyNextJsInternalHistoryState`) and Back restores preserved pages
  (`02-guides/preserving-ui-state.md`). So Back may show the hidden create form, or a reopened
  step's pre-save values and `version` after its own save (`useEditProjectForm` resets to its mount
  values when hidden; `(onboarding)` has no `PageRereadListener`, only `(protected)/layout.tsx`).
  AC-3 and AC-4 need the current record: PLANNING picks a mechanism that re-reads on a traversal
  (e.g. an entry without Next.js state, so popstate reloads; check `app-router.js` onPopState), adds
  an automated check where one can observe it; the deferred row proves it. A `window.history` call
  outside §13's list is an exception named in `implementation.md`, promoted to §13 at acceptance.
- D-06-35 and the heading moving into the gate change what `onboarding/project/page.spec.tsx`,
  `first-project-step/index.spec.tsx` ("pushes step 2 with the new id once, with no replace…")
  and `welcome/page.spec.tsx` expect; PLANNING lists them.
- `docs/architecture/module-map.md` onboarding row: at acceptance.
