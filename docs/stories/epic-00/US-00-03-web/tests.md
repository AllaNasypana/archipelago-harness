---
artifact_type: test_report
story: US-00-03-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-11-13T14:45:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/plan.md, version: 1 }
  - { path: docs/adr/ADR-001-web-testing.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-002-google-sign-in.md, commit: e9c4b124a4ff }
  - { path: docs/adr/ADR-003-react-compiler.md, commit: db980bbea522 }
  - { path: docs/adr/ADR-004-shared-validation-vectors.md, commit: 5c0a4d0d2b9d }
  - { path: docs/adr/ADR-005-id-strategy.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-006-date-time-handling.md, commit: 70980302ed3d }
  - { path: docs/adr/ADR-007-logging-format.md, commit: 70980302ed3d }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
---

# US-00-03-web — Tests

## Tests

All Vitest + Testing Library (jsdom), next to the file under test.

| AC | Test file | Test name (summary) | Level |
| -- | --------- | ------------------- | ----- |
| AC-1 | `apps/web/src/components/layout/auth-layout.spec.tsx` | children in one `main`; logo + children in same `.card`, logo first; app name en/uk; mark `aria-hidden`; toggle before `main`, no navigation/complementary | component |
| AC-1 | `apps/web/src/app/[locale]/(auth)/layout.spec.tsx` | composes `AuthLayout` around children | unit |
| AC-1 | `apps/web/src/components/layout/logo.spec.tsx` | app name en/uk; not a link; decorative non-focusable svg | component |
| AC-2 | `apps/web/src/components/ui/password-input.spec.tsx` | default `type=password`; toggle name en/uk and flips; Tab reachable; Enter/Space/click toggle, focus stays, no submit; icons `aria-hidden`, no `aria-pressed` | component |
| AC-2 | `apps/web/src/hooks/use-password-visibility.spec.ts` | starts hidden; toggle flips both ways | unit |
| AC-3 | `apps/web/src/components/ui/field.spec.tsx` | error `<p>`, `aria-invalid`, describedby with error (+hint) ids; `text-destructive`, no `role=alert`; no error: no `aria-invalid`, hint-only or no describedby | component |
| AC-3 | `apps/web/src/components/ui/input.spec.tsx` | forwards props and `ref`; no own `aria-invalid`; `aria-invalid:border-destructive`, no primary | component |
| AC-4 | `apps/web/src/components/ui/button.spec.tsx` | loading: disabled, `aria-busy`, label kept, one `aria-hidden` spinner, sr-only Loading… (uk too); idle and disabled-only clean; click and Enter do not submit while loading; idle submits once | component |
| AC-4, AC-6 | `apps/web/src/styles/theme.spec.ts` | `--primary`/`--ring` = `#c2410c`; white on primary >= 4.5; primary on card >= 4.5 | unit |
| AC-5 | `auth-layout.spec.tsx`, `input.spec.tsx`, `password-input.spec.tsx` | `w-full`, `max-w-md`, `px-4`, `min-w-0`, no `w-[..px]` | component |
| AC-6 | `apps/web/src/components/ui/field.spec.tsx` | label bound to `Input` and `PasswordInput`; `required` attribute + `aria-hidden` "*"; absent otherwise; distinct ids | component |
| AC-7 | `apps/web/src/features/i18n/utils/messages.spec.ts` (extended) | `common.loading`, `fields.showPassword`, `fields.hidePassword` non-empty and differ en/uk; existing parity test unchanged | unit |

Not automated (stated in spec Open points): the manual 360 px check (AC-5, class assertions only). Enter-submit while loading is asserted (jsdom blocks implicit submit on a disabled default button), so the jsdom fallback is not needed.

## Stubs

Throwing stubs (`not implemented`, no new dependencies) so imports resolve; IMPLEMENTATION replaces each with the real file:

- `apps/web/src/hooks/use-password-visibility.ts`
- `apps/web/src/components/ui/{label,input,button,field,password-input}.tsx`
- `apps/web/src/components/layout/{logo,auth-layout}.tsx`
- `apps/web/src/app/[locale]/(auth)/layout.tsx`

Test support (not a stub, plan row 15): `apps/web/src/test/render-with-i18n.tsx`.
Not created: `cn.ts` (no spec in matrix), `label.spec` (none in matrix). `.gitkeep` files are untouched; IMPLEMENTATION deletes them (plan row 14). `lucide-react`, `clsx`, `tailwind-merge` and `class-variance-authority` are not installed yet (plan row 1).

## Red run

`cd apps/web && pnpm exec vitest run` — exit 1: 10 files failed, 47 tests failed, 206 passed (253), after the final theme.spec fix. All 47 new tests fail:

- 44 component/unit tests: `Error: not implemented` from the stubs (auth-layout 7, logo 4, button 7, field 10, input 4, password-input 9, (auth) layout 1, use-password-visibility 2).
- 3 `messages.spec.ts` AC-7 cases: `expected undefined to deeply equal Any<String>` (keys missing in en/uk).
- 3 `theme.spec.ts` cases fail on token value (`Expected "#c2410c", Received "#f15a24"`; contrast 3.37 < 4.5). Counted within the 47 total.

`pnpm exec tsc --noEmit` clean; `eslint src` 0 errors, 7 warnings (`_props` unused in stubs, removed on implementation).

## Green on entry

- `theme.spec.ts` > `contrastRatio helper > matches the WCAG reference values` passes on entry: it tests the local helper in the spec itself (black/white = 21, white/white = 1), not production code (plan D5). It guards the three failing contrast assertions against a faulty helper.

## Test file hashes

| Test file | SHA-256 |
| --------- | ------- |
| `apps/web/src/app/[locale]/(auth)/layout.spec.tsx` | f8825d956868b2d30caab98ab232e7805428a3f6f1aef7d69f99ed0a7c8cafe0 |
| `apps/web/src/components/layout/auth-layout.spec.tsx` | 65d0fb8c765132c045040ed6748efd50348b7c1ae67b2e569f830972e3807b41 |
| `apps/web/src/components/layout/logo.spec.tsx` | ddccacd6f335134144bddaa7d641aef18a1e93a2512df2503f40a58c7a7fb2c3 |
| `apps/web/src/components/ui/button.spec.tsx` | 3eeafd8678c570de83b2281b97cbca6c0f352c9cb52b47a5082227fc164c2c2a |
| `apps/web/src/components/ui/field.spec.tsx` | 1cb408c1bb4fc1b47800fb155e2d4f844a84716a43d9d577f75ba1e226ac5539 |
| `apps/web/src/components/ui/input.spec.tsx` | 04f69371eccf22bb261cd724684019b9fc0d7b6f222b35d1a5df6a5288fa3917 |
| `apps/web/src/components/ui/password-input.spec.tsx` | d842e44177d75b420cf23d0aa7acff55f61607666f3f9e61a3a9e96470c4977e |
| `apps/web/src/features/i18n/utils/messages.spec.ts` | 0f1322198ac227ea1be18469aafdd6e3bd61e260cb7d67cf03728dc0ca059528 |
| `apps/web/src/hooks/use-password-visibility.spec.ts` | 6b1b7a4d09a6846adc3dbb6cd76a90a85b6288056f9383abef09527858f40be5 |
| `apps/web/src/styles/theme.spec.ts` | 6ad0b9729be04d3ea52a18e070610f9c58c66f229d439b4f6f61f04f359f3bb5 |
| `apps/web/src/test/render-with-i18n.tsx` | 10ed9cb5b0a8262c00b88e8a3d3888fc0b0f27cbc88edd768714d888439c3a7b |
