---
artifact_type: implementation
story: US-01-02-web
layer: web
version: 1
status: APPROVED
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-01/US-01-02-web/spec.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/plan.md, version: 1 }
  - { path: docs/stories/epic-01/US-01-02-web/tests.md, version: 1 }
---

# US-01-02-web — Implementation

## Changes

| File | Change | AC |
| --- | --- | --- |
| `src/features/i18n/messages/en.json`, `uk.json` | add `auth.welcome` keys | AC-1, AC-6 |
| `src/components/ui/button-variants.ts` | new: `buttonVariants` moved out of `button.tsx`, no directive | AC-2, AC-6 |
| `src/components/ui/button.tsx` | imports `buttonVariants`; behavior unchanged | AC-6 |
| `src/components/ui/button-link.tsx` | stub replaced: `next/link` + `buttonVariants` | AC-2, AC-6 |
| `src/features/auth/components/welcome-feature.tsx` | stub replaced: icon tile, title, description | AC-1, AC-6 |
| `src/features/auth/index.ts` | export `WelcomeFeature` | AC-1 |
| `src/app/[locale]/(onboarding)/layout.tsx` | stub replaced: `instant = false`, `AuthLayout` | AC-1, AC-5 |
| `src/app/[locale]/(onboarding)/welcome/page.tsx` | stub replaced: metadata, `requireAccount`, markup, Skip `ButtonLink` | AC-1..AC-6 |

## Deviations from the plan

None. Layout takes `LayoutProps<'/[locale]'>` like `(auth)/layout.tsx` (the stub's `params` prop is not needed).

## Green run

From repo root, `pnpm --filter @archipelago/web ...`:
- `prisma:generate`: OK.
- `lint`: OK, no errors.
- `typecheck`: OK.
- `test`: 68 files, 722 tests passed (`button.spec.tsx` unmodified).
- `build`: OK; `/[locale]/welcome` (`/en/welcome`, `/uk/welcome`) listed as dynamic, with `instant = false` on the layout.

## Notes for review

- Layout classes (`mt-8`, `space-y-6`, `text-left`) are by judgment, mockup not compared pixel-wise; 360 px manual check is left to REVIEW.
- Prettier `--check` flags only pre-existing `require-account.spec.ts` and `locale.spec.ts` (untouched).
