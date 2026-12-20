---
artifact_type: implementation_plan
story: US-06-13-web
layer: web
version: 3
status: APPROVED
updated_at: 2026-12-20T17:53:42Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/context.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec-review.md, version: 2 }
feedback:
  - { at: 2026-12-20T17:48:42Z, from: REVIEW, key: plan_gap }
  - { at: 2026-12-20T17:53:14Z, from: HUMAN_INPUT, comment: 'F1: option (a)' }
---

# US-06-13-web — Plan

## Approach

Welcome gets a second action; a new `(onboarding)/onboarding/` layout holds a wide frame
(`AuthFrame` gains `isWide` and `headerAction`, so the frame classes keep one home). The step
is the existing `CreateProjectForm` with three optional props (`backAction`, `submitLabels`,
`isNameFocusedOnOpen`), whose defaults keep the Create Project page unchanged. Back and Skip Setup
are `GuardedLink`s, so the armed leave guard asks first with no new guard code. The step opens
step 2 with `router.push` from `onCreated`. No request, route handler, proxy or onboarding state is added
(D-06-05 (c)). Welcome keeps `AuthLayout` by moving it from the group layout into a
`welcome/layout.tsx`. This is the least code: one new feature folder, three small edits to existing
components.

## Changes

| # | File (create / modify) | What and why | AC |
| --- | --- | --- | --- |
| 1 | `src/components/layout/auth-frame/index.tsx` (modify) | props `isWide?: boolean`, `headerAction?: ReactNode`; wide: toggle row and `main` `max-w-2xl`, card `p-4 xs:p-6 sm:p-8`; `headerAction`: logo row `flex items-center justify-between gap-4`, else the logo stays centered. Defaults unchanged | AC-2 |
| 2 | `src/features/projects/hooks/use-create-project-form.ts` (modify) | `useCreateProjectForm(onCreated?, isNameFocusedOnOpen = false)`: `useMountEffect` → `form.setFocus('name')` when true. Nothing else changes (`leave()` before `onCreated`, lock, Activity reset) | AC-2, AC-3 |
| 3 | `src/features/projects/components/create-project-form/index.tsx` (modify) | optional props `backAction?: ReactNode` (replaces the Cancel `ButtonLink` in `.form-actions`, same first position), `submitLabels?: { submit: string; submitting: string }`, `isNameFocusedOnOpen?: boolean` → hook. `handleCancel` stays used only by the default Cancel | AC-2 |
| 4 | `src/features/i18n/messages/en.json`, `uk.json` (modify) | add `auth.welcome.createFirstProject` and the `onboarding` namespace (spec → Strings, all keys, real `uk`) | AC-1, AC-2 |
| 5 | `src/features/onboarding/components/wizard-progress/index.tsx` (create) | `WizardProgress({ step }: { step: 1 \| 2 \| 3 })`, client, `useI18n`; markup per spec → Components (`ol` named, `aria-current="step"`, sr-only status via `formatMessage`, Check for done, connectors aria-hidden) | AC-2 |
| 6 | `…/components/wizard-frame/skip-setup-link.tsx` (create, flat: one owner) | `SkipSetupLink()`: `GuardedLink` to `/${locale}/dashboard`, `cn(buttonVariants({ variant: 'ghost' }), '-mr-2 h-auto min-h-9 text-right text-muted-foreground')` | AC-2, AC-4 |
| 7 | `…/components/wizard-frame/index.tsx` (create) | `WizardFrame({ children })`, client: `AuthFrame isWide toggle={<LocaleToggle />} logo={<LogoMark name isCompactBelowXs />} headerAction={<SkipSetupLink />}` | AC-2, AC-4 |
| 8 | `…/components/first-project-step/wizard-back-link.tsx` (create, flat: one owner until US-06-14-web) | `WizardBackLink()`: `GuardedLink` to `/${locale}/welcome`, `cn(buttonVariants({ variant: 'outline' }), 'sm:mr-auto')`, `ArrowLeft` aria-hidden + `onboarding.back` | AC-5 |
| 9 | `src/features/onboarding/hooks/use-first-project-step.ts` (create) | `useFirstProjectStep(): { handleCreated(project: CreatedProject): void }`: `router.push(\`/${locale}/onboarding/goal?project=${project.id}\`)` | AC-3 |
| 9a | `src/features/projects/client.ts` (create, before #10) | client-safe public entry: `export { CreateProjectForm } from './components/create-project-form';` and nothing else (F1 (a)) | AC-2, AC-3 |
| 10 | `…/components/first-project-step/index.tsx` (create) | imports `CreateProjectForm` from `@/features/projects/client`, never `@/features/projects`. `FirstProjectStep()`, client: one hook call; `CreateProjectForm onCreated isNameFocusedOnOpen submitLabels={{ submit: onboarding.project.continue, submitting: projects.form.submitting }} backAction={<WizardBackLink />}` | AC-2, AC-3, AC-5 |
| 11 | `src/features/onboarding/index.ts` (create) | exports `WizardFrame`, `WizardProgress`, `FirstProjectStep` | AC-2 |
| 12 | `src/app/[locale]/(onboarding)/layout.tsx` (modify) | `<><SignedOutListener />{children}</>`; no `AuthLayout` | AC-1, AC-2 |
| 13 | `…/(onboarding)/welcome/layout.tsx` (create) | `<AuthLayout>{children}</AuthLayout>` | AC-1 |
| 14 | `…/(onboarding)/welcome/page.tsx` (modify) | actions row `div.mt-8 flex flex-col justify-center gap-3 xs:flex-row`: default `ButtonLink` to `/${locale}/onboarding/project` (text + `ArrowRight` aria-hidden), then the existing outline Skip | AC-1 |
| 15 | `…/(onboarding)/onboarding/layout.tsx` (create) | `<WizardFrame>{children}</WizardFrame>` | AC-2 |
| 16 | `…/(onboarding)/onboarding/project/page.tsx` (create) | Server Component: `generateMetadata` (`onboarding.project.pageTitle`), `resolveLocale(params)` only; `<WizardProgress step={1} />`, `div` with `h1.page-title` + `p.page-subtitle`, `<FirstProjectStep />`, `<Suspense fallback={null}><SessionGate locale /></Suspense>` | AC-2, AC-6 |
| 17 | Tests (listed in the matrix) | written by TEST_FIRST | all |

## Impact

- **Layout move.** `AuthLayout` leaves the group layout, so `/welcome` keeps its frame only through
  #13. Login, register and the other `(auth)` pages are not in this group; `AuthFrame` callers
  (`AuthLayout`, `global-not-found`, `AppErrorPage`) pass neither prop.
- **Existing tests (expectation changes, matrix `update`):** `(onboarding)/layout.spec.tsx` (no
  `AuthLayout` any more); `welcome/page.spec.tsx` (two links, two focusable elements, "Skip for Now
  is the only action" no longer true). Setup-only: none. Create Project page tests, `CreateProjectForm`
  and `useCreateProjectForm` specs stay green unchanged (defaults).
- **F6 (spec review).** The untouched Back and Skip rows assert the `href`, no dialog, no `router.push`,
  no fetch; "no `replace`" is asserted only on the armed Discard rows (`router.push` called, `replace` not).
- **F4.** Positional `isNameFocusedOnOpen` kept: one boolean, the hook already takes a positional callback.
- **Queries/requests.** One `POST /api/projects` per submit behind the existing lock; `onSettled`
  still invalidates `PROJECTS_QUERY_KEY`. Page reads no data. Repeat after an ambiguous failure
  is the user's (ADR-016 §6): nothing to add.
- **Step 2 URL.** `/onboarding/goal` is Not Found until US-06-14-web (C1, no placeholder).
- `projects/index.ts` unchanged; the EPIC-02 pages keep importing it.
- Module-map row for `onboarding` is added at acceptance (not here).

## Patterns

| § | Topic | How the plan follows it |
| --- | --- | --- |
| §1 | React Compiler | no manual memo in #5–#10; focus through `useMountEffect`: #2 |
| §2 | Proxy | `/onboarding/*` already protected (not in `PUBLIC_PATHS`/`AUTH_PATHS`); no change, a test row proves it |
| §6 | Suspense | #16 awaits only `params`; `SessionGate` inside `Suspense`; no `loading.tsx` |
| §7 | BFF errors | no BFF change; `postCreateProject` mapping reused: #3 |
| §8 | File roles | page/layout compose only (#12–#16); client import of `projects` only through `client.ts` (#9a, owner-approved, promoted at acceptance); one hook per file (#9); component folders with `index.tsx` (#5, #7, #10), flat single-owner parts (#6, #8); feature `index.ts` only (#11); no types outside `types.ts` (props types next to components) |
| §9 | Styles | wide frame classes live only in `AuthFrame` (#1); no new class set: `card`, `page-title`, `page-subtitle`, `form-actions`, `buttonVariants` reused (Back/Skip class sets are single-use, `BrandLink` precedent) |
| §9a | Interactive elements | Back, Skip, Create First Project are links (`GuardedLink`/`ButtonLink`, `focus-ring` via variants); Continue stays the form `Button`: #6, #8, #14 |
| §10 | Localization | every string keyed en + uk, placeholders via `formatMessage`: #4, #5 |
| §10a | Form primitives | form unchanged (`ProjectFields`, submit lock, Enter handler): #2, #3 |
| §12 | Tests | each case once at the lowest level; real harness for the guard (matrix) |
| §13 | Browser navigation | Back/Skip normal pushes via `Link`; step 2 by `router.push`, step 1 stays in history: #8, #9 |

## Migration

None.

## Decisions

- `AuthFrame` options instead of a second frame: one home for the shell classes (§9). Layout nesting
  and the group move follow `03-api-reference/03-file-conventions/route-groups.md` and `layout.md`
  (a layout per folder wraps its segment's pages; a group has no URL).
- `router.push` after create: `03-api-reference/04-functions/use-router.md`; `Link` default push:
  `03-api-reference/02-components/link.md` (all under `apps/web/node_modules/next/dist/docs/`).
- **F1 — owner chose (a), 2026-12-20.** `features/projects/index.ts` also exports the server gates
  (`ProjectDetailsGate`, `EditProjectGate` → `server-only` → `pg`), so a `'use client'` file cannot
  import it (`next build` fails), and the page cannot pass `onCreated` to a client form (props must be
  serializable: `01-app/01-getting-started/05-server-and-client-components.md`). Fix: `features/projects/client.ts`
  re-exports `CreateProjectForm` only (#9a); a client file of another feature imports that entry, as
  `server.ts` serves server code. It must reach no `server-only` code: proven by `pnpm turbo run build`
  (one level; no extra spec). At acceptance, promote to §8 (`08-file-roles.md`): a feature whose client
  components another feature's client file needs adds `client.ts` (client-safe re-exports, never a gate);
  such a file never imports a mixed `index.ts`.
- No library, no ADR needed. Not adding a `WizardBackLink` folder until a second importer (§8).

## AC → test matrix

| AC | Test level | Test file | Cases (incl. boundaries) |
| --- | --- | --- | --- |
| AC-1 | component (en, uk) | `src/app/[locale]/(onboarding)/welcome/page.spec.tsx` (update) | Create First Project link `/<locale>/onboarding/project` before Skip (`/<locale>/dashboard`) in DOM; two links; both `focus-ring`; the three "one link / only focusable / only action" expectations become two links, two focusables, no button |
| AC-1, AC-2 | unit | `(onboarding)/layout.spec.tsx` (update), `(onboarding)/welcome/layout.spec.tsx` (new), `(onboarding)/onboarding/layout.spec.tsx` (new) | group: `SignedOutListener` before children, no `AuthLayout`; welcome: `AuthLayout` around children; wizard: `WizardFrame` around children |
| AC-2 | component | `src/components/layout/auth-frame/index.spec.tsx` (modify) | `isWide`: `main` and toggle row `max-w-2xl`; `headerAction` after the logo inside the card; neither prop: existing cases green |
| AC-2, AC-4 | component (en, uk) | `src/features/onboarding/components/wizard-frame/index.spec.tsx` | no `nav`/`aside`, one `main`, logo name; Skip Setup link `/<locale>/dashboard`; toggle before `main` |
| AC-2 | component (en, uk) | `src/features/onboarding/components/wizard-progress/index.spec.tsx` | `ol` "Setup steps"; three names; step 1: Project `aria-current`, sr "(step 1 of 3, current step)", "(step 2 of 3, not started)"; step 2: Project "completed" with check, Goal current; no links |
| AC-2, AC-6 | component (en, uk) | `src/app/[locale]/(onboarding)/onboarding/project/page.spec.tsx` | one `h1` + subtitle, `WizardProgress step 1`, `FirstProjectStep`, `SessionGate` in `Suspense`; title metadata; unknown locale → `notFound`; rendered with `params` only, no `fetch` |
| AC-2 | component | `src/features/onboarding/components/first-project-step/index.spec.tsx` | focus in Project name after mount; no Cancel; Back first control of `.form-actions`, Continue last; Continue / Продовжити |
| AC-2 | unit | `src/features/projects/hooks/use-create-project-form.spec.tsx` (modify) | no flag: nothing focused on mount; flag: Name focused |
| AC-2 | existing | `create-project-form/index.spec.tsx`, `use-create-project-form.spec.tsx` | EPIC-02 validation, 409 text, toast, keyboard blocks stay green; no new copy (spec → Tests) |
| AC-3 | component (en, uk) | `first-project-step/index.spec.tsx` | valid values → one `POST /api/projects`; Creating… while pending; `router.push` once `/<locale>/onboarding/goal?project=p-1`, no `replace`, no toast; failure → step stays, values kept, no push |
| AC-3 | existing | `use-create-project-form.spec.tsx` "leaves before onCreated runs" | unchanged |
| AC-4 | component (en, uk; step in `WizardFrame` + `LeaveGuardProvider`) | `first-project-step/index.spec.tsx` | untouched: Skip `href` dashboard, no dialog/push/fetch; changed: dialog, Stay keeps values + no push, Discard → push dashboard, no fetch |
| AC-5 | component (en, uk, same harness) | `first-project-step/index.spec.tsx` | untouched: Back `href` `/<locale>/welcome`, no dialog/push/fetch; changed: dialog, Discard → push welcome, `replace` not called, no fetch |
| AC-5 | existing | `create-project-form/index.spec.tsx` leave-guard it.each | language toggle with a changed form stays covered |
| AC-6 | unit | `src/proxy.spec.ts` (modify) | `/en` and `/uk` `/onboarding/project`: no cookie → 307 to login; `__Host-session` → pass through |
| AC-2, AC-3 | build | `pnpm turbo run build --filter=@archipelago/web` | `first-project-step` client graph reaches no `server-only`/`pg` (Vitest cannot see it; F1) |
| AC-2 | existing | `features/i18n/utils/messages.spec.ts` | en/uk key parity covers #4 |
| AC-2, AC-4, AC-5 | manual, deferred | — | real Tab order, browser Back with a changed form, 320 px no horizontal scroll, logo mark only below 360 px; evidence: notes + screenshots |

## Checks

`pnpm --filter @archipelago/web prisma:generate`, then `pnpm turbo run lint typecheck test build --filter=@archipelago/web`
(`build` is required: Vitest cannot see a server module in the client graph, F1);
`pnpm exec prettier --check` on changed files; `node scripts/pattern-check.mjs --gate`.

## Feedback addressed

| Finding | Change |
| --- | --- |
| F1 | Owner chose (a): row #9a `projects/client.ts`, #10 imports it, Decisions → F1 rewritten, `build` kept in Checks |
| F2 | no change: the §8 exception for component `index.tsx` holds (review: note) |
