---
artifact_type: specification
story: US-06-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T17:18:30Z
produced_by: spec-writer
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/clarification.md, version: 1 }
feedback:
  - { at: 2026-12-20T17:18:00Z, from: SPEC_REVIEW, key: changes_required }
risk: normal
---

# US-06-13-web — Create the first Project in the onboarding wizard

## Summary

Welcome gets **Create First Project**, which opens step 1 of the optional onboarding wizard at
`/<locale>/onboarding/project`. The step is a no-sidebar wide card (logo, Skip Setup, three-step
progress indicator, heading) around the EPIC-02 Create Project form. Back takes the place of its
Cancel, and a create opens step 2 with the new Project's id in the URL. No onboarding state is
stored (D-06-05 (c), D-01-23). Carried over from EPIC-01 (D-01-01). Risk stays `normal`: no session, cookie or BFF change.

## Acceptance criteria

- **AC-1** Given Welcome, then it shows **Create First Project** (primary, first) beside **Skip for
  Now** (outline, still to `/<locale>/dashboard`); no email verification is needed (ONB-AC-05); Create First Project is a link to
  `/<locale>/onboarding/project` in the current locale. Below 360 px the two stack, primary on
  top. _(ONB-AC-04, ONB-AC-06, ONB-AC-07, UI-AC-07, UI-05)_
- **AC-2** Given step 1, then there is no sidebar, and a card `max-w-2xl` shows, in order: the
  logo (mark only below 360 px) with **Skip Setup** beside it, the progress indicator (three
  steps: Project, Goal, Weekly Focus; Project current) and the heading "Create your first
  project" with its subtitle. Below them is the EPIC-02 Create Project form with its fields,
  validation, messages, Enter behaviour, `409 project_name_taken` under Name and Save failed toast
  (top right, D-02-14) unchanged; Enter on the button submits (D37). The focus starts in Project name. The language toggle stays above the card.
  _(UI-AC-06, UI-AC-08, ONB-AC-08, ONB-AC-18, FR-045, FR-051, PRJ-AC-002…008, PRJ-AC-040, D-01-09,
  README → Onboarding wizard)_
- **AC-3** Given a valid form, when **Continue** is pressed, then the button shows "Creating…"
  and locks. One `POST /api/projects` stores the Project. Then
  `/<locale>/onboarding/goal?project=<id>` opens with a push, with no success toast. Inside the wizard this
  replaces FR-012's landing on `/projects/[id]` (D-01-09); the Create Project page keeps it. A
  failure keeps the step open with every value, step 2 does not open and no success is shown
  (PRJ-AC-040); the user repeats. Each create is its own commit: a later Skip or leave does not
  undo it. _(ONB-03, ONB-AC-09, ONB-AC-10, FR-012, FR-049, ADR-016 §6, D-01-09, C1)_
- **AC-4** Given Skip Setup with an untouched form, then `/<locale>/dashboard` opens at once and
  no request is sent. With a changed form, Unsaved Changes asks first: **Stay on Page** keeps the
  values, and **Discard Changes** opens the Dashboard with nothing created; an unsaved draft is not a record. _(ONB-02, ONB-AC-19,
  ONB-AC-20, ONB-AC-21, ONB-AC-22, ONB-AC-24, FR-007, FR-050, D-02-23)_
- **AC-5** Given Back with an untouched form, then `/<locale>/welcome` opens by a normal
  navigation that adds a history entry. With a changed form, Unsaved Changes asks first, with
  the outcomes of AC-4 but Discard opens Welcome. The language toggle and browser Back with a
  changed form ask the same way. _(FR-007 D42, FR-050, D-02-23, C2)_
- **AC-6** Given `/<locale>/onboarding/project` opened directly by a signed-in user (no query, no
  earlier step), then step 1 renders as in AC-2. It reads and writes no onboarding state. A
  signed-out visit is redirected to Login by the existing proxy. _(D-06-05 (c), D-01-23, ONB-07)_

## Out of scope

| What | Owner / reason |
| --- | --- |
| Step 2 `/onboarding/goal`: until it exists the target renders Not Found in the shell | US-06-14-web (C1, no placeholder) |
| The reopened step 1 (`?project=`, edit form, "Review your first project", Save and Continue), Welcome's button leading to it, browser Back from step 2 | US-06-14-web (R1, D-06-04, D42). It may change how AC-3 writes history (push kept here per §13 default) |
| Redirect of steps 2 and 3 without ids; step 3; Finish | US-06-14-web, US-06-15-web (D-06-05) |
| Any onboarding state or session marker. FR-007 "not offered again on later sign-ins" and D11 hold because only the registration redirect leads to Welcome | D-06-05 (c), D-01-23 |
| README note "a step opened outside a fresh registration redirects" | superseded by D-06-05 (c); the owner edits the README |
| Dashboard empty state after skipping (FR-007 bullet 2), ONB-AC-23, ONB-AC-25…28 | EPIC-07 (D-01-02) |
| Weekly Focus 1–5 Goals bullet of FR-007 | US-06-15-web |
| Changes to the api, the BFF route, `postCreateProject`, the schema or the shared validation vectors | none needed: `POST /api/projects` as is |

## Design — web

### Route

| Path | File | Role |
| --- | --- | --- |
| group layout | `app/[locale]/(onboarding)/layout.tsx` (change) | `SignedOutListener` then `children`; **no longer** wraps `AuthLayout` |
| `/<locale>/welcome` | `app/[locale]/(onboarding)/welcome/layout.tsx` (new) | `<AuthLayout>{children}</AuthLayout>`: Welcome keeps `AuthFrame` `max-w-md` |
| | `welcome/page.tsx` (change) | adds Create First Project (AC-1) |
| `/<locale>/onboarding/*` | `app/[locale]/(onboarding)/onboarding/layout.tsx` (new) | `<WizardFrame>{children}</WizardFrame>` |
| `/<locale>/onboarding/project` | `onboarding/project/page.tsx` (new) | Server Component: `generateMetadata` (title), awaits `resolveLocale(params)` only; `<WizardProgress step={1} />`; `<div>` with `h1.page-title` + `p.page-subtitle`; `<FirstProjectStep />`; `<Suspense fallback={null}><SessionGate locale={locale} /></Suspense>` as Welcome |

- Nested layouts inside a route group: `03-api-reference/03-file-conventions/route-groups.md`,
  `layout.md`. No `loading.tsx`, no `instant` export, nothing awaited before the frame (§6).
- No search param is read (D-06-05 (c): step 1 needs no id). No redirect, no proxy change:
  `/onboarding/*` is outside `PUBLIC_PATHS` and `AUTH_PATHS` (§2, `features/auth/constants.ts`).

### Components

New feature **`features/onboarding/`** (the wizard; module-map row added at acceptance, R8).
`index.ts` exports `WizardFrame`, `WizardProgress` and `FirstProjectStep`.

| File | Role | Content |
| --- | --- | --- |
| `components/layout/auth-frame/index.tsx` (change) | layout | two optional props, defaults unchanged: `isWide?: boolean` (toggle row and `main` `max-w-2xl` instead of `max-w-md`; card `p-4 xs:p-6 sm:p-8`); `headerAction?: ReactNode` (rendered after the logo, row `flex items-center justify-between gap-4`; without it the logo stays centered). The one home of the frame classes (§9): the wizard copies none |
| `features/onboarding/components/wizard-frame/index.tsx` | component (client) | `AuthFrame isWide toggle={<LocaleToggle />} logo={<LogoMark name={appName} isCompactBelowXs />} headerAction={<SkipSetupLink />}` |
| `…/wizard-frame/skip-setup-link.tsx` | component (flat, one owner) | `GuardedLink` to `/<locale>/dashboard`, `cn(buttonVariants({ variant: 'ghost' }), '-mr-2 h-auto min-h-9 text-right text-muted-foreground')` (BrandLink precedent) |
| `features/onboarding/components/wizard-progress/index.tsx` | component (client, `useI18n`) | props `{ step: 1 \| 2 \| 3 }`; `ol` `aria-label`=progress label. Per step an `li` holds a `size-7` dot (current: `bg-primary` number; done: `bg-primary` `Check`; coming: `border-input` number; numbers and icons `aria-hidden`), the name (current `font-medium`; others `hidden xs:inline`) and `sr-only` "(step N of 3, status)". The current `li` has `aria-current="step"`. Connector `li aria-hidden` `h-px flex-1`, `bg-primary` after a done step. Steps are not links |
| `features/onboarding/components/first-project-step/index.tsx` | component (client) | one hook call; renders `CreateProjectForm` with `onCreated={handleCreated}`, `isNameFocusedOnOpen`, `submitLabels={{ submit: continue, submitting: projects.form.submitting }}`, `backAction` = `WizardBackLink` to `/<locale>/welcome` |
| `…/first-project-step/wizard-back-link.tsx` | component (flat, one owner until step 2 reuses it) | `GuardedLink`, `cn(buttonVariants({ variant: 'outline' }), 'sm:mr-auto')`, `ArrowLeft` `aria-hidden` + `onboarding.back` |
| `features/onboarding/hooks/use-first-project-step.ts` | hook | `useFirstProjectStep(): { handleCreated(project: CreatedProject): void }`: `router.push` to `/<locale>/onboarding/goal?project=<project.id>` (`03-api-reference/04-functions/use-router.md`) |
| `features/projects/components/create-project-form/index.tsx` (change) | component | new optional props, defaults = today's Create Project page: `backAction?: ReactNode` replaces the Cancel `ButtonLink` in `.form-actions` (same DOM position: first); `submitLabels?: { submit: string; submitting: string }`; `isNameFocusedOnOpen?: boolean` passed to the hook |
| `features/projects/hooks/use-create-project-form.ts` (change) | hook | `useCreateProjectForm(onCreated?, isNameFocusedOnOpen = false)`: `useMountEffect` → `form.setFocus('name')` when true. Everything else unchanged: `leave()` before `onCreated`, submit lock, `isLoading` until the route changes, Activity reset |

- Back is **not** Cancel. Cancel awaits `leave()` and never asks (FR-050). Back is a
  `GuardedLink`, so a changed form asks first (D-02-23, mockup "Back · unsaved"). Skip Setup
  works the same way.
- The leave guard (`LeaveGuardProvider` in `[locale]/layout.tsx`) is armed by the reused form
  (`useUnsavedChangesGuard`). `GuardedLink` → `useGuardedNavigate` →
  `guard.request(() => router.push(href))` while armed; a plain `Link` push otherwise
  (`components/ui/guarded-link/use-guarded-navigate.ts`).
- Success: `useCreateProjectForm.handleValid` awaits `leave()` and then calls `onCreated`
  (`use-create-project-form.ts`). So step 2 opens with the guard released and the button still
  `isLoading`. `push` keeps step 1 in history (§13 default; README "Back, Forward and a reload
  keep the step").

### Form

Unchanged EPIC-02 form (`createProjectSchema`, `ProjectFields`, Zod codes = api codes; no new
rule, so no shared vectors; ONB-AC-08). Fields in tab order: Project name, Priority (P1–P3,
none preselected, PRJ-BR-011), Description (≤ 1000). Submit: `onSubmit` with the synchronous
lock (§10a); Enter per FR-051 (`handleFormEnterKeyDown`); Ctrl/Cmd+Enter submits. Actions row
`.form-actions`: Back, then Continue (`ArrowRight`) in the DOM. Below `sm` Back is on top;
from `sm` Back is left (`sm:mr-auto`) and Continue right.

### UI states

| State | Shows |
| --- | --- |
| Default | empty fields, no radio chosen, counter 0 / 1000, Continue enabled; focus in Project name |
| Validation | EPIC-02 errors under fields on submit; first failing field focused; no request |
| Saving | Continue `isLoading` "Creating…", submits ignored; stays loading until step 2 opens |
| Saved | step 2 URL opens (push); no toast |
| Save failed | 5xx / timeout / network / unreadable: destructive toast `errors.unexpected`, values kept, Continue idle, focus Project name; `409 project_name_taken`: text under Name, Name focused, no toast |
| Session ended | existing `useSessionEndedRedirect` inside `postCreateProject`; `SessionGate` / `SignedOutListener` as Welcome |
| Back · unsaved / Skip Setup · unsaved | `UnsavedChangesDialog` (Stay on Page focused first). Stay: dialog closes, values and errors kept, focus back on the link used. Discard: Welcome / Dashboard |
| Tab close or reload while changed | browser's own confirmation (existing guard) |

No empty, disabled or loading-skeleton state: the page reads no data.

### Design

- Mockups: `ui-05-welcome.html` (UI-05), `ui-15-create-first-project.html` (UI-15) states Default,
  Validation, Saving, Save failed, Skip Setup · unsaved and Back · unsaved (create form only);
  frame and indicator from `onboarding.js` (`frame`, `progress`, `back`, `NOTES`). Edit
  states → US-06-14-web.
- README → EPIC-06 → Onboarding wizard applied: `max-w-2xl`, no illustrations, Back in Cancel's
  place, Unsaved Changes on Back and Skip Setup. Its "redirects to the Dashboard" sentence is
  replaced by D-06-05 (c). App shell: no sidebar (FR-045, UI-AC-06), no `BrandLink`: the logo
  is not a link.
- Welcome actions: `div.mt-8 flex flex-col justify-center gap-3 xs:flex-row` with
  `ButtonLink` default (text + `ArrowRight` `aria-hidden`) then the existing outline Skip.
  One primary per page (README → Actions).
- Tokens and classes reused: `card`, `page-title`, `page-subtitle`, `form-actions`,
  `buttonVariants`, `bg-primary`, `text-primary-foreground`, `border-input`, `bg-border`,
  `xs:`. New: none (AuthFrame props are the one home for the wide frame).
- Light theme only (NFR-007); orange is never an error colour.

### Strings

Message files `features/i18n/messages/{en,uk}.json`; new namespace `onboarding`; every string
externalized with real `uk` text (EPIC-06 Localization release gate).

| Key | en | uk |
| --- | --- | --- |
| `auth.welcome.createFirstProject` | Create First Project | Створити перший проєкт |
| `onboarding.skipSetup` | Skip Setup | Пропустити налаштування |
| `onboarding.back` | Back | Назад |
| `onboarding.progress.label` | Setup steps | Кроки налаштування |
| `onboarding.progress.steps.project` | Project | Проєкт |
| `onboarding.progress.steps.goal` | Goal | Ціль |
| `onboarding.progress.steps.weeklyFocus` | Weekly Focus | Тижневий фокус |
| `onboarding.progress.stepStatus` | (step {number} of 3, {status}) | (крок {number} з 3, {status}) |
| `onboarding.progress.status.done` | completed | виконано |
| `onboarding.progress.status.current` | current step | поточний крок |
| `onboarding.progress.status.coming` | not started | не розпочато |
| `onboarding.project.pageTitle` | Create your first project · Archipelago | Створіть свій перший проєкт · Archipelago |
| `onboarding.project.heading` | Create your first project | Створіть свій перший проєкт |
| `onboarding.project.subtitle` | A project is a bigger area of your focus, like a professional, personal or learning initiative. | Проєкт — це більша сфера вашого фокусу: професійна, особиста чи навчальна ініціатива. |
| `onboarding.project.continue` | Continue | Продовжити |

Reused: `projects.form.submitting` (Creating… / Створення…), `common.appName`,
`unsavedChanges.*`, `errors.*`, `projects.form.*` fields. Placeholders via `formatMessage`
(§10). The `done` status and Check dot are part of the shared indicator. Step 1 never shows
them; US-06-14/15 use `step` 2 and 3, and they are tested here so the frame ships whole (story
Notes: the frame comes with step 1).

### BFF and data

- Only the existing `POST /api/projects` (`withSameOrigin`) through `postCreateProject`; no
  new route handler, adapter, cookie or session effect. Error mapping unchanged (§7): field codes
  under fields, other codes → `errors.unexpected` toast, `session_*` → session-ended redirect.
- No retry by the hook or the BFF; after an ambiguous failure the user repeats (ADR-016 §6;
  `onSettled` invalidates `PROJECTS_QUERY_KEY` as now).
- No onboarding state: nothing is read or written to mark the wizard (D-06-05 (c), D-01-23).
  This is a design note, verified by review: no BFF, cookie or storage call is added.
- No email verification (ONB-AC-05): `SessionGate` → `requireAccount` only redirects an ended
  session and never reads `emailVerified` (`features/auth/components/session-gate/index.tsx`);
  a design note, no gate is added.

### Accessibility

- Keyboard path on step 1: language toggle → Skip Setup → Project name (initial focus) →
  Priority group → Description → Back → Continue. The DOM order matches the visual order at
  every width (NFR-005).
- Logo below 360 px: mark only, the name stays `sr-only` (`LogoMark isCompactBelowXs`).
- Indicator: `ol` named, current step by `aria-current="step"` plus weight and fill, never
  colour alone; each step's state in `sr-only` text (WCAG 1.4.1).
- Dialog focus trap and return per the existing `UnsavedChangesDialog` (NFR-005).
- 320 px: one column below `sm`, actions stacked, no horizontal scroll (NFR-006, D33, README Mobile).

## Tests

| Case | Level | The test asserts |
| --- | --- | --- |
| AC-1 Welcome | component (en + uk) | a link "Create First Project" / "Створити перший проєкт" with `href` `/<locale>/onboarding/project` precedes Skip for Now (still `/<locale>/dashboard`) in the DOM; two links, both `focus-ring` |
| AC-1, AC-2 layouts | unit | group layout: `SignedOutListener` before children, no `AuthLayout`; Welcome layout: `AuthLayout` around children; wizard layout: `WizardFrame` around children |
| AC-2 AuthFrame options | component | `isWide`: `main` and toggle row `max-w-2xl`; `headerAction` rendered after the logo in the card; defaults keep the existing tests green |
| AC-2 frame | component | no `nav` / `aside`; one `main`; logo name present; Skip Setup link `/<locale>/dashboard` (en, uk); language toggle before `main` |
| AC-2 indicator | component (en + uk) | `ol` named "Setup steps"; three step names; `step=1`: only Project `aria-current="step"`, sr text "(step 1 of 3, current step)" and "(step 2 of 3, not started)"; `step=2`: Project "(step 1 of 3, completed)" with the check, Goal current; no links |
| AC-2 step page | component (en + uk) | one `h1` with the heading, the subtitle, `WizardProgress` with `step` 1, `FirstProjectStep`, `SessionGate` inside `Suspense`; `generateMetadata` title; unknown locale → `notFound` |
| AC-2 form in the step | component | focus in Project name after mount; no Cancel; Back is the first control of `.form-actions` and Continue the last; Continue / Продовжити |
| AC-2 opt-in focus | unit | without `isNameFocusedOnOpen` nothing is focused on mount; with it Name is |
| AC-2 EPIC-02 behaviour reused | existing | `create-project-form/index.spec.tsx`: "shows the Name and Priority errors for an empty submit, sends nothing, focuses Name (AC-2)", "shows the %s duplicate text under Name, focused, with every value kept (AC-4)", "shows a destructive toast, keeps the fields and leaves the button enabled (AC-5)", the "CreateProjectForm keyboard" block; `use-create-project-form.spec.tsx` "useCreateProjectForm failures (AC-5)" block |
| CreateProjectForm defaults | existing | "links %s Cancel to the Projects list (AC-1)", "shows \"Creating…\" and sends nothing more on a second click while pending (AC-3)", "opens the Project page when no onCreated is given (AC-3)" stay green |
| AC-3 success | component (en + uk) | valid values → one `POST /api/projects`; Continue shows Creating… while pending; `router.push` once with `/<locale>/onboarding/goal?project=p-1`; no `replace`; no toast |
| AC-3 leave before step 2 | existing | `use-create-project-form.spec.tsx` "leaves before onCreated runs (AC-5, AC-6)" |
| AC-4 Skip Setup | component (step inside `WizardFrame` and `LeaveGuardProvider`, en + uk) | untouched: Skip Setup is a link with `href` `/<locale>/dashboard`; after a click no dialog, no `router.push` (the unarmed `GuardedLink` is a plain `Link`, `use-guarded-navigate.ts`), no fetch. Changed: dialog; Stay keeps values, no push; Discard → `router.push` `/<locale>/dashboard`, no fetch |
| AC-5 Back | component (same harness, en + uk) | untouched: Back is a link with `href` `/<locale>/welcome` and no `replace` (a `Link` pushes by default); after a click no dialog, no `router.push`, no fetch. Changed: dialog first; Discard → `router.push` `/<locale>/welcome`, no `replace`, no fetch |
| AC-5 language toggle, browser Back while changed | existing | `create-project-form/index.spec.tsx` it.each in "CreateProjectForm leave guard (US-02-07-web)" (the language toggle row); browser Back is the deferred row below |
| AC-6 signed out | unit (`proxy.spec.ts`, new cases) | `/en/onboarding/project` and `/uk/onboarding/project` without a session cookie → `307` to `/<locale>/login`; with `__Host-session` they pass through (`x-middleware-next`) |
| AC-6 direct visit | component (step page spec) | rendered with only `params` (no `searchParams`) the step renders; no `fetch` during render |
| Strings parity | existing | `features/i18n/utils/messages.spec.ts` "en and uk have the same keys (AC-5)" |
| AC-2, AC-4, AC-5 in a browser: real Tab order, browser Back with a changed form, 320 px with no horizontal scroll, logo mark below 360 px | manual, deferred | keyboard pass and 320 px check of the epic's verification story |

## Open points

- The Create First Project link on Welcome is a plain `ButtonLink`: Welcome has no form, so
  there is nothing to guard.
- US-06-14-web reuses `WizardBackLink`; then it moves to its own folder (§8 "imported from two
  folders").
- `AuthFrame` callers (`AuthLayout`, `global-not-found`, `AppErrorPage`) pass neither new prop.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Tests → AC-4 and AC-5 untouched rows observe the link `href` (en + uk), no dialog, no `router.push`, no fetch; `router.push` stays only on the Discard rows |
| F2 | Tests → new row "AC-6 signed out": `proxy.spec.ts` cases for `/en\|uk/onboarding/project` with and without a session cookie |
| F3 | BFF and data: design note that `SessionGate` never reads `emailVerified` (ONB-AC-05); no test row |
| F4 | not changed: the hook signature is PLANNING's choice |
| F5 | not changed: the done state ships with the frame per the story Notes |
