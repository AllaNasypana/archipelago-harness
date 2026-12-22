---
artifact_type: test_report
story: US-06-14-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T19:12:00Z
produced_by: test-writer
feedback:
  - { at: 2026-12-20T19:08:50Z, from: TEST_FIRST, note: "REWORK: lint no-unused-vars on stub params; pattern-check §8 on gate files" }
inputs:
  - { path: docs/stories/epic-06/US-06-14-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-14-web/plan.md, version: 1 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
---

# US-06-14-web — Tests

Paths under `apps/web/src/`; `onb/` = `features/onboarding/`; `comp/` = `onb/components/`. Each spec runs en + uk where it renders text. `update` = existing file changed.

## Contract assumptions (plan leaves open)

- Gates and `CreateFirstProjectLink` take `{ locale: Locale; searchParams: Promise<query> }`; pages pass the resolved locale and the unawaited promise on (Next `redirect.md`: `redirect(url, RedirectType.replace)`).
- `FirstGoalStep` props `{ projects, today, projectId }`; `ReviewProjectStep` props `{ project }`, both keyed by the id in the gate.
- `@/features/goals` exports `requireActiveProjects`, `CreateGoalLoadError`; `@/features/projects` exports `ProjectLoadError`; `@/features/onboarding` exports both gates, `WizardFormFallback`, `CreateFirstProjectLink`, `firstProjectTitle`.
- D-06-35 is observed through a `window.history.replaceState` spy before the one `router.push`.

## Tests

| AC | Test file | Test name (short) | Level |
| - | - | - | - |
| 7 | onb/utils/wizard-project-param.spec.ts | absent/id/malformed → none/id; empty, repeated → invalid | unit |
| 2–5 | onb/utils/wizard-hrefs.spec.ts | four builders; optional ids; encoding of `/`, space, `&` | unit |
| 4 | onb/utils/first-project-title.spec.ts | id → review title; none, empty, repeated → create | unit |
| 3, 4 | onb/utils/mark-entry-for-reload.spec.ts | replaceState `({_N:true}, '', href)`, state has no `__NA` | unit |
| 3, 4 | onb/utils/next-history-contract.spec.ts | canary: Next passes `_N` state through; popstate reloads without `__NA` | unit |
| 7 | onb/utils/require-wizard-project.spec.ts | Active → Project; archived, 403, 404, 400 → Dashboard replace; session codes propagate; 5xx/429 → null | unit |
| 7 | comp/first-goal-step-gate/index.spec.tsx | none, empty, repeated, unknown id, empty list → Dashboard; either read null → Load error; usable id → step | component |
| 4, 7 | comp/first-project-step-gate/index.spec.tsx | none → create heading + step; invalid → Dashboard; id → review heading, subtitle, keyed step; null → Load error | component |
| 1, 7 | app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx | h1, subtitle, indicator 2, Suspense + fallback, query not awaited, title, `notFound` | component |
| 4, 7 | app/[locale]/(onboarding)/onboarding/project/page.spec.tsx (update) | no own heading, two Suspense, query not awaited, title by query | component |
| 1, 2, 6 | comp/first-goal-step-gate/first-goal-step.spec.tsx | Project text, Name focus, Back/Continue; one POST; step 3 push; Skip/Back guard (Stay, Discard) | component |
| 1 | goals/components/create-goal-form/index.spec.tsx (update) | no focus by default; `isNameFocusedOnOpen`; `backAction` + `submitLabels` | component |
| 3 | onb/hooks/use-first-project-step.spec.tsx | mark before one push | hook |
| 2, 3 | onb/hooks/use-first-goal-step.spec.tsx | mark + push step 3; `goal.projectId` wins (p-2) | hook |
| 4, 5, 6, 7 | comp/first-project-step-gate/review-project-step.spec.tsx | saved values, Back href, no Check; unchanged → no fetch; PATCH + version + Saving…; stale; archived toast; guard | component |
| 4, 7 | projects/hooks/use-edit-project-form.spec.tsx (update) | with `onSaved`: unchanged, updated, archived → `archivedHref` | hook |
| 5 | comp/create-first-project-link/index.spec.tsx | href with id; none/empty/repeated → no query; encoded | component |
| 5 | app/[locale]/(onboarding)/welcome/page.spec.tsx (update) | link in Suspense, link-less skeleton fallback, props; order; session boundary | component |
| 1, 4 | comp/wizard-form-fallback/index.spec.tsx | busy, `sr-only` status, no heading, control or link | component |
| 6 | features/i18n/hooks/use-locale-toggle.spec.tsx (update) | switch keeps `?project=&goal=` | hook |
| 3, 4 | comp/first-project-step-gate/first-project-step.spec.tsx (moved, update) | "marks its entry, then pushes step 2…" | component |
| 1, 4, 6, 7 | projects/components/edit-project-form/index.spec.tsx, goals/components/create-goal-load-error/index.spec.tsx (moved) | existing cases, import path only | component |


## Stubs

| File | Why |
| - | - |
| onb/utils/{wizard-project-param,wizard-hrefs,first-project-title,mark-entry-for-reload,require-wizard-project}.ts, onb/types.ts (`WizardProjectParam`) | planned signatures; params read with `void`, throw `not implemented` |
| onb/hooks/{use-first-goal-step,use-review-project-step}.ts | same |
| comp/first-goal-step-gate/{index,first-goal-step}.tsx, comp/first-project-step-gate/{index,review-project-step}.tsx, comp/wizard-form-fallback/index.tsx, comp/create-first-project-link/index.tsx, app/.../onboarding/goal/page.tsx | components render an empty fragment (a stub the §8 check reads as a component); `WizardQuery` added to `onb/types.ts` |
| comp/first-project-step-gate/first-project-step.tsx, projects/components/edit-project-form/index.tsx, goals/components/create-goal-load-error/index.tsx | re-export of the old file so the three moved specs (no expectation change) stay green; IMPLEMENTATION moves the code and deletes the old file |
| onb/index.ts, goals/index.ts, projects/index.ts | one-line exports the specs import |

Moved specs replace the three old ones (deleted).

## Red run

`pnpm --filter @archipelago/web exec vitest run <24 spec files>`: exit 1, 158 failed (re-run after the stub fix; failures now sit at the assertion of an empty stub or at `not implemented`) (the rest: existing and green-on-entry cases).

- New utils, hooks, gates, pages, link, fallback, steps: fail at the stub call (`not implemented`); against old code, at the assertion (`replaceState` 0×, `onSaved` 0×).
- `create-goal-form`: "Name focused with `isNameFocusedOnOpen`" (not focused), "`backAction` replaces Cancel" (Cancel present).
- `use-edit-project-form`: 3 `onSaved` cases (unchanged still PATCHes; `updated` calls `replace`, not `onSaved`; `archived` replaces to Details).
- `first-project-step.spec`: 2 (en, uk) mark-before-push (`replaceState` not called).
- `project/page.spec`: 8 fail (old page imports `FirstProjectStep`, heading in page, one Suspense, fixed title).
- `welcome/page.spec`: 2 fail (link not in a Suspense with a skeleton fallback).

## Feedback addressed

Lint `no-unused-vars` on 25 stub parameters: each is read with `void` (no underscore names). §8 lines: `Query` moved to `onb/types.ts` as `WizardQuery`; gate, link and fallback stubs return an empty fragment so they read as components. Specs and hashes unchanged.

## Green on entry

| Test | Reason |
| - | - |
| `next-history-contract.spec.ts` (2) | canary of the installed Next source; fails on an upgrade |
| `use-locale-toggle` keeps the query | `select` already appends `window.location.search` (spec says so) |
| `create-goal-form`: "no focus by default" | default behaviour must not change |
| `welcome/page.spec` order, one h1 + two links, focus ring | the spec mocks `CreateFirstProjectLink` as a sync link; holds before and after |
| `project/page.spec` unknown locale | old page already calls `notFound` |
| `first-project-step.spec` other cases, `edit-project-form`, `create-goal-load-error` | moved, expectations unchanged |

Known typecheck errors until IMPLEMENTATION: `create-goal-form/index.spec.tsx` (props `isNameFocusedOnOpen`, `backAction`), `use-edit-project-form.spec.tsx` (`onSaved`, `archivedHref`). Lint: 0 errors; no warning in a file of this story (3 remaining warnings are in untouched files). `node scripts/pattern-check.mjs --gate`: 0 lines to fix.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| - | - | - | - |
| 3, 4 | Sign in as a new user; Welcome → Create First Project, save a Project; on step 2 press the browser's Back; change Name, Save and Continue; press browser Back again; change Name once more and Save and Continue | Back shows "Review your first project" with the saved values (also after a reload); after the save, Back shows the new Name; the next save has no conflict Banner | screen recording or screenshots of the three Back states |
| 6 | On step 2 press Tab from Goal name to the end; repeat on the reopened step 1 at 320 px | order fields, Back, Continue (Save and Continue); no horizontal scroll | screenshots at 320 px, order noted |

## Test file hashes

| Test file | SHA-256 |
| - | - |
| app/[locale]/(onboarding)/onboarding/project/page.spec.tsx | 46fbc8326a0ec6bf354337b9614a7d9852067cd88a712b3090f23c003a48f0dc |
| app/[locale]/(onboarding)/welcome/page.spec.tsx | befdad1282e9a6ed8083a030607bf408e6d7bb75dd830261dc7d4c0220990f1d |
| features/goals/components/create-goal-form/index.spec.tsx | 99a3814be1ecea89dcbfd2eb8cd7ed9c56ad2bb5a3631b184a7e7bcfec7426e1 |
| features/i18n/hooks/use-locale-toggle.spec.tsx | 0b3843386b91b1d57145ee97e4f4b8c40872020432c5d2c321f775770fbe0209 |
| features/projects/hooks/use-edit-project-form.spec.tsx | 396e3e9011d5379f4519263f19f18d0c554b4575e258cbf69a477daa9e40e7d8 |
| app/[locale]/(onboarding)/onboarding/goal/page.spec.tsx | 17d43b36bc1910562cc59c3c224a5f6cae636c4c35405200f6b403b75a54b5a8 |
| features/goals/components/create-goal-load-error/index.spec.tsx | e5e05df301898492b1552ef48037f9cf96caedc30626b581821e7c101ab7ec63 |
| features/onboarding/components/create-first-project-link/index.spec.tsx | f1db64ca344c79d6e682db34fdced42a2ff2e21fbeca9563cb1e45030a6bc459 |
| features/onboarding/components/first-goal-step-gate/first-goal-step.spec.tsx | 90465ba9c0b53ddfb5baed7cd5e1e6d1501c5ff10521c19e6755fd7b9ec370a5 |
| features/onboarding/components/first-goal-step-gate/index.spec.tsx | 2f6f6d4272533d5e3e470fb29f819e3546665418660955899e87142b6fa6464a |
| features/onboarding/components/first-project-step-gate/first-project-step.spec.tsx | c06fb89589c0975f79778282dd9131b254eb81f4fe99ffc70b0a67ced1ff45aa |
| features/onboarding/components/first-project-step-gate/index.spec.tsx | 783395635817ca6e8d63f063f706798148b08c7b847f2f9e834fb6d7d5af0302 |
| features/onboarding/components/first-project-step-gate/review-project-step.spec.tsx | 963d04fc993d4ec5632d946eb6978ae00114992ffea81add07c915af4fb504ff |
| features/onboarding/components/wizard-form-fallback/index.spec.tsx | 459f2435d7bea24098050ce060f08ea590a57727fa876e8f0e405a8f4a4b51cc |
| features/onboarding/hooks/use-first-goal-step.spec.tsx | fa16b48ca9f86f6d9ab5e6c600174cc7d5415a0e2cbe5331a110bb1eeb8c0b04 |
| features/onboarding/hooks/use-first-project-step.spec.tsx | 310e7278be917f75b15a36402bdec01e68890d2002e15496236cbc51d92fe468 |
| features/onboarding/utils/first-project-title.spec.ts | 99d8f6bfa08cc848707eb1b966a47a19d26a7fbb0fd6b1d0830f60aed84b3489 |
| features/onboarding/utils/mark-entry-for-reload.spec.ts | 09769782793604801d51a63228a77ae9f7a88244143c9b3be4b7a5f988652808 |
| features/onboarding/utils/next-history-contract.spec.ts | 4658cd42558d1083b401659e9f3e7cdea3bb6b85879e72d210d67e00160f307d |
| features/onboarding/utils/require-wizard-project.spec.ts | 65979b77160839bb814e47eaf07770fe6830daf4241184a6533cf2127d12ffbf |
| features/onboarding/utils/wizard-hrefs.spec.ts | fcb035b21c8d7de042eaf89edcf5551ebe87fae8f399da7febfa1c05d9d4ebdd |
| features/onboarding/utils/wizard-project-param.spec.ts | d5ed3da0f924d73ec844e0a1a38eae41b0f83ea0c6eca0eaa8318d46991eabdd |
| features/projects/components/edit-project-form/index.spec.tsx | fed1023569d5f89aa2f5a230ad49c1d04effc542da11056803c76a8410c2c21d |
