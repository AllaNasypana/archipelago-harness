---
artifact_type: review
story: US-00-03-web
layer: web
version: 1
status: APPROVED
verdict: PASS
updated_at: 2026-11-13T12:46:00Z
produced_by: story-reviewer
inputs:
  - { path: docs/stories/epic-00/US-00-03-web/story.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/spec.md, version: 3 }
  - { path: docs/stories/epic-00/US-00-03-web/plan.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-03-web/tests.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-03-web/implementation.md, version: 1 }
  - { path: AGENTS.md, commit: 045b378da44d }
  - { path: apps/web/AGENTS.md, commit: e417318873ab }
  - { path: apps/web/docs/web-patterns.md, commit: 045b378da44d }
---

# US-00-03-web — Review

## Verdict

PASS — all checks green, every AC (AC-1..AC-7) is asserted by a passing test (AC-5 by class
assertions only, as the spec allows), test hashes match, and no blocking finding.

## Checks

Run from the repo root on the working tree (base `045b378`, story changes uncommitted).

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm db:up` | 0 | postgres + mailpit healthy |
| `pnpm --filter @archipelago/api prisma:generate` | 0 | Prisma Client 7.10.1 generated |
| `pnpm turbo run lint typecheck test build` | 0 | 12/12 tasks (4 cached: shared/api-client); web lint clean, web typecheck clean, web 26 files / 257 tests passed, web build ok; api 13 files / 93 tests passed |
| `pnpm --filter @archipelago/api test:e2e` | — | not run: web story, no HTTP flow in apps/api |
| `grep -rli f15a24 apps/web/src` (plan Checks) | 1 | no match (old orange gone) |
| `grep -rnE "useMemo\|useCallback\|React.memo" apps/web/src/components apps/web/src/hooks` (plan Checks) | 1 | no match (ADR-003) |
| `git diff 045b378 -- pnpm-lock.yaml` (plan Checks) | — | four new packages + transitive entries; also pnpm peer re-resolution (see F5) |
| `pnpm --filter @archipelago/api test:cov` (to confirm F5 is harmless) | 0 | 93 tests passed, coverage report generated |
| `shasum -a 256` over the 11 files in `tests.md` | — | all 11 match |
| `pnpm exec prettier --check` over the story's changed web files (apps/web) | 1 | 6 files flagged (see F3, F4); not a registered check, not in lint or CI |

## AC coverage

| AC | Test | Passing |
| -- | ---- | ------- |
| AC-1 | `components/layout/auth-layout.spec.tsx` (one `main`, logo + children in same `.card`, logo first, app name en/uk, mark `aria-hidden`, `Language` group EN/УКР before `main`, no navigation/complementary); `components/layout/logo.spec.tsx`; `app/[locale]/(auth)/layout.spec.tsx` | yes (no test asserts the absence of a `banner` landmark, F7) |
| AC-2 | `components/ui/password-input.spec.tsx` (default `password`, en/uk names flip, Tab reachable, Enter/Space/click toggle, focus stays, no submit, icons `aria-hidden`, no `aria-pressed`); `hooks/use-password-visibility.spec.ts` | yes |
| AC-3 | `components/ui/field.spec.tsx` (error `<p>` with id, `aria-invalid`, describedby error+hint, `text-destructive`, no `role=alert`, absent cases); `components/ui/input.spec.tsx` (`aria-invalid:border-destructive`, never sets `aria-invalid`) | yes |
| AC-4 | `components/ui/button.spec.tsx` (disabled, `aria-busy`, label kept, one `aria-hidden` spinner, sr-only Loading…/Завантаження…, idle/disabled clean, click and Enter do not submit while loading, idle submits once); `styles/theme.spec.ts` (white on `--primary` >= 4.5) | yes — Enter-submit is asserted, the jsdom fallback was not needed |
| AC-5 | `auth-layout.spec.tsx`, `input.spec.tsx`, `password-input.spec.tsx` class assertions (`w-full`, `max-w-md`, `px-4`, `min-w-0`, no `w-[..px]`) | yes — verified by class assertions only; manual 360 px check not performed (no render route until US-01-01-web) |
| AC-6 | `field.spec.tsx` (label bound to Input and PasswordInput, `required` + `aria-hidden` "\*", absent otherwise, distinct ids); `styles/theme.spec.ts` (`--primary` on `--card` >= 4.5) | yes |
| AC-7 | `features/i18n/utils/messages.spec.ts` (parity + three keys non-empty and differ en/uk) | yes |

## Findings

| # | Severity | Part | File:line | Finding | Fix |
| - | -------- | ---- | --------- | ------- | --- |
| F1 | non-blocking | Readability | `apps/web/src/components/ui/field.tsx:27-30` | `control` is built by three mutating `if`s: derived values beyond one expression in a UI file (apps/web AGENTS.md "File roles"). No state, effect or handler, and the spec puts the contract in `Field`, so not a §8 block. | Build it as one object literal with conditional spreads, e.g. `{ id, ...(required && { required: true }), ...(error && { 'aria-invalid': true }), ...(describedBy && { 'aria-describedby': describedBy }) }`. |
| F2 | non-blocking | Readability | `apps/web/src/components/ui/field.tsx:6` | `FieldControlProps` is exported from the component file, not a `<Component>Props` (§8 types rule). Spec v3 and plan row 9 fix it there and `components/ui` has no `types.ts`. | Keep; promoted as P1 so the next review does not flag it. |
| F3 | non-blocking | Readability | `apps/web/src/components/ui/password-input.tsx:11-25` | Not Prettier-formatted (AGENTS.md §5 "follow existing formatter"). `implementation.md` says only pre-existing/test files were flagged; this is implementation code. | `prettier --write` the file. |
| F4 | non-blocking | Readability | `auth-layout.spec.tsx`, `field.spec.tsx`, `password-input.spec.tsx`, `styles/theme.spec.ts`, `messages.spec.ts` | Not Prettier-formatted. Four are new TEST_FIRST files (cannot be reformatted before review without breaking the `tests.md` hashes); `messages.spec.ts` was already unformatted at `045b378`. | Run `prettier --write` on them at acceptance, before the story commit. |
| F5 | non-blocking | Scope | `pnpm-lock.yaml` | Beyond the four packages, pnpm re-resolved peers: the `@vitest/coverage-v8` snapshot now points vitest at `@types/node@20.19.43` (was 24.19.2), and `eslint-import-resolver-typescript` peer keys were deduplicated. No direct version changed; `api test:cov` and all lints pass. The plan check "only the four new packages" is not literally met. | None needed; noted for the human. |
| F6 | non-blocking | Correctness | `apps/web/src/components/ui/password-input.tsx:32` | `absolute inset-y-0 right-0` with `size-9` (36 px) inside a 40 px `Input`: the explicit height wins, so the toggle is top-aligned, ~4 px off-center. Visual only. | e.g. `absolute top-1/2 right-0.5 -translate-y-1/2`, or drop `inset-y-0` in favor of a full-height button. |
| F7 | non-blocking | Correctness | `apps/web/src/components/layout/auth-layout.spec.tsx` | AC-1 says "no app header", but no test asserts the absence of a `banner` landmark (the spec's test row named only navigation/complementary). The implementation renders no `<header>`. | Add `queryByRole('banner')` to be null when the file is next touched. |
| F8 | non-blocking | Contract | `docs/stories/epic-00/US-00-03-web/implementation.md:2` | `artifact_type: implementation` is not the registry key `implementation_report` (`artifact-schema.md`: "a key from artifact-paths.yaml"). | Use `implementation_report` on the next revision. |

## Promote

- **P1** — `apps/web/docs/web-patterns.md` §8 "File roles", append after the "Shared code" bullet:
  "- `components/ui` and `components/layout` hold generic primitives and import no feature, with
  one exception: they may import `@/features/i18n` (its `index.ts` only) for UI strings
  (`useI18n`) and `LocaleToggle`, so callers never pass labels such as the loading text. A
  `components/ui` component may export the argument type of its render prop next to it (e.g.
  `FieldControlProps` in `field.tsx`). (US-00-03-web)"
- **P2** — `apps/web/docs/web-patterns.md` §9 "Styles", append after the "Text sizes and spacing"
  bullet:
  "- `--primary` (and `--ring`, which follows it) is `#c2410c` (D-01-14), so white text on it and
  `text-primary` on `--card` meet WCAG AA 4.5:1. Mockups drawn in the brighter `#f15a24` are read
  with this value; do not add a second, brighter orange token. `src/styles/theme.spec.ts` asserts
  the contrast. Orange is never an error color: errors use `destructive` plus text (NFR-007)."
- **P3** — `apps/web/docs/web-patterns.md`, new section after §10, "## 10a. Form primitives":
  "Settled in US-00-03-web. Form fields compose `Field` with `Input` or `PasswordInput` from
  `components/ui`: `<Field label={…} error={errors.email?.message}>{(c) => <Input {...c}
  {...register('email')} />}</Field>`; the render prop carries `id`, `required`, `aria-invalid`
  and `aria-describedby`, so a field never sets them itself. `Field` is a Client Component taking
  a function child, so it is rendered from Client Components (the form) only. Every `<form>` sets
  `noValidate` (`Field required` sets the native attribute), the submit `Button` gets
  `isLoading={formState.isSubmitting}`, and the submit handler also guards against a double
  submit; a disabled button alone is not the whole rule. Errors render as text under the field,
  with no per-field `role="alert"`."

## For the human

- **Look at:** `components/ui/field.tsx` (render-prop contract that every form story will use),
  `components/ui/button.tsx` (`disabled`/`aria-busy` placed after the prop spread so callers cannot
  override them), `styles/theme.css` (app-wide primary change to `#c2410c`: active nav, accent
  badges and focus rings all darken).
- **Unverified:** AC-5 manual 360 px check — verified by class assertions only; perform it in
  US-01-01-web when the first auth page exists. Enter-submit while loading *is* covered by an
  automated test.
- **Before the story commit:** run `pnpm exec prettier --write` on the six files of F3/F4 (hashes
  bind only through REVIEW). Consider adding `prettier --check` to the lint pipeline or CI as a
  follow-up: today nothing enforces formatting.
- **Residual risks:** `Field` is `'use client'` with a function child, so it cannot be rendered
  from a Server Component (fine for RHF forms; captured in P3). The `src/hooks/` placement of
  `use-password-visibility.ts` is a spec-stated one-off, not a precedent — not promoted.
- **Framework:** `layout.tsx` with `LayoutProps<'/[locale]'>` and the `(auth)` route group match
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md` and
  `route-groups.md`; the only deprecation there concerns synchronous `params`, which this layout
  does not read.
- **Security:** no BFF, cookie, token, session or logging change; nothing from AGENTS.md §7 is
  touched.
