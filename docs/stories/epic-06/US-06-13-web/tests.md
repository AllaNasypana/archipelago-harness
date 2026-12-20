---
artifact_type: test_report
story: US-06-13-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-12-20T17:54:19Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-06/US-06-13-web/story.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/spec.md, version: 2 }
  - { path: docs/stories/epic-06/US-06-13-web/plan.md, version: 3 }
---

# US-06-13-web — Tests

Paths are under `apps/web/src/`. Texts in tests are literal en/uk strings from spec → Strings.

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `app/[locale]/(onboarding)/welcome/page.spec.tsx` | two links; Create First Project to `/<locale>/onboarding/project` before Skip; both `focus-ring`, two focusables, no button (en, uk) | component, update |
| AC-1, AC-2, AC-6 | `app/[locale]/(onboarding)/layout.spec.tsx` | no `AuthLayout`; `SignedOutListener` before the child | unit, update |
| AC-1 | `app/[locale]/(onboarding)/welcome/layout.spec.tsx` | wraps the page in `AuthLayout` | unit |
| AC-2 | `app/[locale]/(onboarding)/onboarding/layout.spec.tsx` | wraps the step in `WizardFrame` | unit |
| AC-2, AC-6 | `app/[locale]/(onboarding)/onboarding/project/page.spec.tsx` | one h1 + subtitle, indicator step 1, step, no fetch; order; `SessionGate` in `Suspense`; title; unknown locale → `notFound` (en, uk) | component |
| AC-2 | `components/layout/auth-frame/index.spec.tsx` | `isWide` → `max-w-2xl` on main and toggle row; `headerAction` after the logo in the card | component, update |
| AC-2, AC-4 | `features/onboarding/components/wizard-frame/index.spec.tsx` | no nav/aside, one main, logo name; Skip Setup link to dashboard after the logo; toggle before main (en, uk) | component |
| AC-2 | `features/onboarding/components/wizard-progress/index.spec.tsx` | named list of three; step 1/2/3 states: `aria-current`, sr text, check only when done; no links (en, uk) | component |
| AC-2 | `features/projects/hooks/use-create-project-form.spec.tsx` | no flag: nothing focused; flag: Name focused | unit, update |
| AC-2 | `features/onboarding/components/first-project-step/index.spec.tsx` | Name focused on mount; no Cancel; Back first and Continue last in `.form-actions` (en, uk) | component |
| AC-3 | same | pending label + one POST while pending; one push to `/<locale>/onboarding/goal?project=p-1`, no replace, no toast; failure keeps values, no push (en, uk) | component |
| AC-4, AC-5 | same | Skip Setup / Back: untouched → `href`, no dialog, push or fetch; changed → dialog, Stay keeps values and no push; Discard → one push to the dashboard / Welcome, no replace, no fetch (en, uk) | component |
| AC-6 | `proxy.spec.ts` | `/en`, `/uk` `/onboarding/project`: no cookie → 307 to login; session cookie → passes | unit, update |

Existing tests kept as the plan says (not edited): `create-project-form/index.spec.tsx`, `messages.spec.ts`.

## Stubs

Throw `not implemented`; IMPLEMENTATION replaces each (the plan's #5, #7, #10–#11, #13, #15, #16):

- `features/onboarding/index.ts`, `components/wizard-progress/index.tsx`, `components/wizard-frame/index.tsx`, `components/first-project-step/index.tsx`
- `app/[locale]/(onboarding)/welcome/layout.tsx`, `onboarding/layout.tsx`, `onboarding/project/page.tsx` (default + `generateMetadata`)

The new props (`isWide`, `headerAction`, the hook's second argument) are not stubbed: their tests compile under Vitest and fail at the assertion; `pnpm typecheck` of the specs is red until IMPLEMENTATION adds them (plan #1–#3).

## Red run

`pnpm exec vitest run <11 files>` (in `apps/web`): exit 1, 57 failed, 111 passed, 10 of 11 files failing. The 111 include the unchanged old tests of these files.

- welcome page (6): link count 1 → 2; Create First Project link not found; focusables 1 → 2.
- group layout (1): `AuthLayout` count 1 → 0. welcome layout (1): stub call.
- wizard layout (1), step page (7), wizard frame (6), wizard progress (8), first-project-step (22): stub call `not implemented` at render, before the first assertion (the matrix needs the real component).
- auth-frame (2): `max-w-2xl` missing; `headerAction` not rendered.
- hook (1): "focuses Name on mount with the flag", Name not focused. "no flag" passes on entry.

## Green on entry

| Test | Reason |
| --- | --- |
| `proxy.spec.ts` "/onboarding/project" 4 cases (AC-6) | the proxy already protects every path outside `PUBLIC_PATHS`/`AUTH_PATHS`; plan #2 adds no code, the rows guard it |
| hook "focuses nothing on mount without the flag" (AC-2) | current default; guards the opt-in |
| group layout "puts SignedOutListener before the page child" | order already holds; kept for AC-6 |

## Feedback addressed (rerun, plan v1 → v3)

| Plan change | Effect on tests |
| --- | --- |
| F1: `features/projects/client.ts` (#9a), step imports it | none: tests render the real step and mock only `fetch`, `next/navigation` and the locale action; the client graph is proven by `pnpm turbo run build`, not Vitest. `client.ts` is a plain re-export, not a stub |
| F6: untouched Back/Skip assert `href`, no dialog, no push, no fetch; `replace` only on armed Discard | already asserted in `first-project-step/index.spec.tsx` (AC-4, AC-5 rows); no edit |
| F4: positional `isNameFocusedOnOpen` | hook spec already calls it positionally |

All 11 hashes re-verified unchanged; `node scripts/pattern-check.mjs --gate`: nothing found.

## Deferred manual checks

| AC | Steps | Expected | Evidence to capture |
| --- | --- | --- | --- |
| AC-2, AC-4 | Sign in, open `/en/onboarding/project`, press Tab from the page start | order: language toggle, Skip Setup, Project name (already focused), Priority, Description, Back, Continue; visible ring on each | notes of the order |
| AC-5 | On step 1 type in Project name, press the browser Back | Unsaved changes dialog; Stay on Page keeps the values; Discard Changes leaves | notes + screenshot of the dialog |
| AC-2 | Open step 1 at 320 px width, then at 359 px | no horizontal scroll, actions stacked; logo shows the mark only below 360 px | screenshots at 320 and 359 px |

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| `apps/web/src/app/[locale]/(onboarding)/layout.spec.tsx` | 71c7d980dd29ee6175912b167980813faec5c7280d320da04ca7bad944fe2721 |
| `apps/web/src/app/[locale]/(onboarding)/welcome/page.spec.tsx` | 92050dbfaf295567f6fa9fe1fe23e26f8a5f17ea395f85ce334b78b51f5d4d7f |
| `apps/web/src/app/[locale]/(onboarding)/welcome/layout.spec.tsx` | 1cdfb9be3252bc51cae1dd23ce51e4f803264212ff6de858a89aee2a07653719 |
| `apps/web/src/app/[locale]/(onboarding)/onboarding/layout.spec.tsx` | 70a5d5b15aea29ab01e97cd67d80f7b9f13679165f657cf94e036031fcbb8545 |
| `apps/web/src/app/[locale]/(onboarding)/onboarding/project/page.spec.tsx` | 1d7080562838b52c492a9476e13fcf561fe5c2557f41fbe56741cd57bb38a230 |
| `apps/web/src/components/layout/auth-frame/index.spec.tsx` | de2db20a2703f6cace16e9a0caa9bc4b925dbb5060612c39f64b4e395a8f7276 |
| `apps/web/src/features/onboarding/components/wizard-frame/index.spec.tsx` | 3f2f941fbdfbacbbea83714a5eced10b1f7c7d4d72c4e65bb8e2ba010f27615c |
| `apps/web/src/features/onboarding/components/wizard-progress/index.spec.tsx` | 10a0f2c4c11d82837b202775c7fc361d73024dc7e61bac526de2bdb586fe7d30 |
| `apps/web/src/features/onboarding/components/first-project-step/index.spec.tsx` | a50d7f9ad506da2020c7dac5b13828a9ae2b8762969e7fa59d6db586b914c29d |
| `apps/web/src/features/projects/hooks/use-create-project-form.spec.tsx` | 7bd5c390fae6ed4d6e85bd08fd407158866cf2faab365569b0829aaa81b9740f |
| `apps/web/src/proxy.spec.ts` | 38daf580f2c30bc64ea774ecee9d29561d81e1afa715add06f46f767dd627be5 |
