---
artifact_type: tests
story: US-01-02-web
layer: web
version: 1
status: APPROVED
risk: normal
updated_at: 2026-11-15T10:30:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/plan.md, version: 1 }
---

# US-01-02-web — Tests

## Tests

| AC | Test file | Test name | Level |
| --- | --- | --- | --- |
| AC-1 | `src/app/[locale]/(onboarding)/welcome/page.spec.tsx` | renders one h1, the subtitle, three feature rows and one link; no nav/aside (en, uk) | component |
| AC-1 | same | has no button and no "Go to Dashboard" text (en, uk) | component |
| AC-1, AC-6 | same | shows feature titles and descriptions from the messages (en, uk) | component |
| AC-1, AC-6 | same | sets the tab title (en, uk) | unit |
| AC-1 | same | calls notFound() for an unknown locale | unit |
| AC-2, AC-4 | same | Skip for Now links to `/<locale>/dashboard` (en, uk) | component |
| AC-2 | same | has no form and calls no fetch (en, uk) | component |
| AC-3 | same | no verification banner, status or alert (en, uk); renders when account is null (en, uk); source imports no verification module | component / static |
| AC-5 | same | awaits requireAccount once with the locale (en, uk); propagates redirect; no markup before it resolves | unit |
| AC-6 | same | decorative icons aria-hidden, Skip is the only focusable element with `focus-ring` (en, uk) | component |
| AC-1, AC-5 | `src/app/[locale]/(onboarding)/layout.spec.tsx` | composes AuthLayout around the children; `instant === false` | unit |
| AC-1, AC-6 | `src/features/auth/components/welcome-feature.spec.tsx` | li with title and description; icon aria-hidden `size-5`; icon tile classes | component |
| AC-2, AC-6 | `src/components/ui/button-link.spec.tsx` | anchor with href; default and outline style classes with `focus-ring`; merges className and forwards props | component |
| AC-4 | `src/components/layout/nav-items.spec.ts` | no item points to /welcome | unit |
| AC-4 | `src/components/layout/profile-menu.spec.tsx` | has no link to /welcome, closed or open | component |
| AC-5 | `src/proxy.spec.ts` | `/en|uk/welcome` without cookie to login; with cookie passes, no Dashboard redirect | unit |
| AC-5 | `src/features/auth/utils/session-paths.spec.ts` | `/welcome` is neither public nor auth path | unit |

Unchanged and not touched: `button.spec.tsx`, `sign-in-form.spec.tsx`, `require-account.spec.ts`, `messages.spec.ts` (generic parity covers new keys). AC-6 360 px layout is manual (REVIEW).

## Stubs

Throw-stubs so the tests compile (IMPLEMENTATION replaces them):

- `src/app/[locale]/(onboarding)/layout.tsx` (also `instant = true`, deliberately wrong so the `false` assertion fails)
- `src/app/[locale]/(onboarding)/welcome/page.tsx` (`generateMetadata`, default page)
- `src/features/auth/components/welcome-feature.tsx`
- `src/components/ui/button-link.tsx`

Not stubbed: `button-variants.ts`, `features/auth/index.ts` export (page test mocks `@/features/auth` and takes `WelcomeFeature` from its file), message keys.

## Red run

`pnpm --filter @archipelago/web exec vitest run` (cwd apps/web): exit 1; 33 failed, 689 passed (4 files failed).

- page.spec.tsx (en, uk, 28 tests incl. generic), button-link.spec (4), welcome-feature.spec (3): `Error: not implemented` from the stubs, i.e. the behavior is missing.
- layout.spec.tsx: composes test fails with `not implemented`; `instant` test fails `expected true to be false` (stub value).

`pnpm exec tsc --noEmit`: clean. eslint: 0 errors (unused-parameter warnings in stubs only).

## Green on entry

Guards of existing behavior, pass now and must stay green:

- `proxy.spec.ts` `/welcome` cases: proxy already treats unknown paths as protected.
- `session-paths.spec.ts` `/welcome` row.
- `nav-items.spec.ts`: no welcome item exists.
- `profile-menu.spec.tsx` "no link to /welcome".

## Test file hashes

| Test file | SHA-256 |
| --- | --- |
| apps/web/src/app/[locale]/(onboarding)/layout.spec.tsx | 6f30718b4eecf6b9970452def34c5d6a1d1ddf5a8d3d469ac86920cc9c318e2d |
| apps/web/src/app/[locale]/(onboarding)/welcome/page.spec.tsx | 95cb777c37ce952a0326dc0fa34391ef2699d87962266ac2c1c68a1a6f3a034e |
| apps/web/src/features/auth/components/welcome-feature.spec.tsx | 965ec7e9b98fb02ef0faef0fcb8354d4ecaefc11964a750f53405322bc752545 |
| apps/web/src/components/ui/button-link.spec.tsx | 675e2bc2894d99985208c3b10b09c6dab778daf57d593483dd56ca173cbdf32d |
| apps/web/src/components/layout/nav-items.spec.ts | 57a3a069556dfef7e69ab04f54471d625a5420be0338e5317c22faf9292f525c |
| apps/web/src/components/layout/profile-menu.spec.tsx | 9a9fa2207dd1928d12b476268d6a12ba528416031fddd5785f5fc7556946538e |
| apps/web/src/proxy.spec.ts | a69bbfeb3a84b84a0b0a4d888f1c634cdd8b91e2233dd00509ce2ecb2ed7e40a |
| apps/web/src/features/auth/utils/session-paths.spec.ts | 83eed2ceb762b5fc2d01ba843bd832af4ce8e401f64360e841b1bf6460d884be |
