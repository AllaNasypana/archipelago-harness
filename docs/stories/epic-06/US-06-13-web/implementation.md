---
artifact_type: implementation_report
story: US-06-13-web
layer: web
version: 4
status: APPROVED
updated_at: 2026-12-20T18:13:35Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/plan.md, version: 3 }
  - { path: docs/stories/epic-06/US-06-13-web/tests.md, version: 2 }
feedback:
  - { at: 2026-12-20T17:54:37Z, from: RERUN, comment: 'plan v3, tests v2' }
  - { at: 2026-12-20T18:08:03Z, from: HUMAN_ACCEPTANCE, comment: 'потрібно підправити стиль кнопок, як варіант забрати gap-2 та з 479px - щоб кнопки розміщалиля одна під онною' }
  - { at: 2026-12-20T18:11:13Z, from: HUMAN_INPUT, comment: 'A' }
---

# US-06-13-web — Implementation

## Changes

Paths under `apps/web/src/`.

| File | Change | AC |
| --- | --- | --- |
| `components/layout/auth-frame/index.tsx` | `isWide` (`max-w-2xl`, card padding) and `headerAction` (logo row with the action); defaults unchanged | AC-2 |
| `features/projects/hooks/use-create-project-form.ts` | second argument `isNameFocusedOnOpen = false`: `useMountEffect` → `setFocus('name')` | AC-2 |
| `features/projects/components/create-project-form/index.tsx` | optional `backAction` (replaces Cancel), `submitLabels`, `isNameFocusedOnOpen` | AC-2, AC-3, AC-5 |
| `features/i18n/messages/en.json`, `uk.json` | `auth.welcome.createFirstProject`, namespace `onboarding` (en + uk, edited as text: no reformat of other lines) | AC-1, AC-2 |
| `features/onboarding/components/wizard-progress/index.tsx` | indicator: named `ol`, `aria-current`, sr-only status, Check for done, aria-hidden connectors | AC-2 |
| `features/onboarding/components/wizard-frame/{index,skip-setup-link}.tsx` | `AuthFrame isWide` with logo, toggle, Skip Setup `GuardedLink` | AC-2, AC-4 |
| `features/projects/client.ts` | new client-safe entry: re-exports `CreateProjectForm` only (plan #9a, F1 (a)) | AC-2, AC-3 |
| `features/onboarding/components/first-project-step/{index,wizard-back-link}.tsx` | `CreateProjectForm` (from `@/features/projects/client`) with Back, Continue label, focus | AC-2, AC-3, AC-5 |
| `features/onboarding/hooks/use-first-project-step.ts` | `handleCreated`: `router.push` to `/<locale>/onboarding/goal?project=<id>` | AC-3 |
| `features/onboarding/index.ts` | exports `WizardFrame`, `WizardProgress`, `FirstProjectStep` (stubs replaced) | AC-2 |
| `app/[locale]/(onboarding)/layout.tsx` | `SignedOutListener` + children, no `AuthLayout` | AC-1, AC-6 |
| `app/[locale]/(onboarding)/welcome/layout.tsx` | `AuthLayout` around Welcome | AC-1 |
| `app/[locale]/(onboarding)/welcome/page.tsx` | Create First Project `ButtonLink` before Skip; row `mt-8 flex flex-col gap-3`: always stacked, full width, primary on top (owner choice A) | AC-1 |
| `app/[locale]/(onboarding)/onboarding/layout.tsx` | `WizardFrame` around the step | AC-2 |
| `app/[locale]/(onboarding)/onboarding/project/page.tsx` | metadata, indicator step 1, heading, step, `SessionGate` in `Suspense`; no search param | AC-2, AC-6 |

AC-6 (proxy) needed no code: `/onboarding/*` is outside `PUBLIC_PATHS` and `AUTH_PATHS`.

## Deviations from the plan

| Item | Plan / spec | Now | Why |
| --- | --- | --- | --- |
| Welcome actions row (plan #14; spec AC-1 "Below 360 px the two stack", Design "Welcome actions") | `flex flex-col justify-center gap-3 xs:flex-row` | `flex flex-col gap-3`: stacked at every width, buttons stretch to the card width, Create First Project on top | owner chose **A** at HUMAN_INPUT 2026-12-20T18:11:13Z after the HUMAN_ACCEPTANCE comment; the spec line "below 360 px" reads "always" for Welcome. `justify-center` dropped: no effect in a stretched column |

The Next.js APIs used (`router.push`, `Link`, nested layouts) are those the plan cites.

## Green run

After the last edit:

| Command | Result |
| --- | --- |
| `pnpm turbo run lint typecheck test --filter=@archipelago/web` | exit 0; 718 files, 13442 tests passed |
| `pnpm --filter @archipelago/web test:int` | exit 0; 22 files, 379 tests passed |
| `pnpm --filter @archipelago/web build` | exit 0 |
| `node scripts/pattern-check.mjs --gate` | nothing found, 0 lines to fix |
| `pnpm exec prettier --check` (welcome `page.tsx`) | clean |

The first turbo run this round failed one test in `features/focus/.../weekly-plan-create.spec.tsx` ("holds it after the first edit…", a file this story does not touch); alone it passed 84/84 and the full rerun above passed: a timing flake, not this change. Lint prints 3 warnings, all in files this story does not touch.

## Feedback addressed

HUMAN_INPUT (answer "A") to last round's two questions about the HUMAN_ACCEPTANCE comment on the Welcome buttons:

| Question | Answer | Change |
| --- | --- | --- |
| Breakpoint: A always stack / B below 480 px | A | `welcome/page.tsx` actions row `mt-8 flex flex-col gap-3`: one under the other at every width, full width, Create First Project first (see Deviations) |
| `gap-2` in the shared `buttonVariants` / row `gap-3` | not answered | nothing changed: `buttonVariants` `gap-2` (icon-to-label, every button) and the row `gap-3` kept, the recommended option. With the buttons stacked the label no longer wraps, which was the reason given for dropping it |

No test changed: `welcome/page.spec.tsx` asserts the link order, hrefs and focus ring, not the layout classes; the stacked layout at a real width stays for the owner's look at acceptance.

## Test repairs

None.

## Notes for review

- §8 exception claimed: `pattern-check.mjs` (non-gate) flags the component line of `auth-frame/index.tsx`, `create-project-form/index.tsx`, `first-project-step/index.tsx`, `wizard-frame/index.tsx` and `wizard-progress/index.tsx` because it compares the function with the file name `index`; §8 puts every component of `components/layout` and `features/<feature>/components` in `<kebab-name>/index.tsx`, so the file cannot be renamed. `WizardStep`/`StepState` moved to `features/onboarding/types.ts` and `stepState` to `utils/step-state.ts`. The new `projects/client.ts` is the owner-approved §8 entry (plan F1, to be promoted at acceptance). No other §8 / §9 exception is claimed. `WizardBackLink` and `SkipSetupLink` are flat single-owner files; class sets are single-use (`BrandLink` precedent).
- Deferred manual checks of `tests.md` left as they are.
- No BFF, cookie, storage or proxy change; no onboarding state (D-06-05 (c)).
