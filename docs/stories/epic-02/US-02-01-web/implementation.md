---
artifact_type: implementation_report
story: US-02-01-web
layer: web
version: 2
status: APPROVED
updated_at: 2026-11-26T17:30:00Z
produced_by: next-implementor
inputs:
  - { path: docs/stories/epic-02/US-02-01-web/story.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/context.md, version: 2 }
  - { path: docs/stories/epic-02/US-02-01-web/spec.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/plan.md, version: 4 }
  - { path: docs/stories/epic-02/US-02-01-web/tests.md, version: 6 }
  - { path: docs/stories/epic-02/US-02-01-api/spec.md, version: 2 }
feedback:
  - { at: 2026-11-26T17:08:00Z, from: HUMAN_ACCEPTANCE, comment: 'H2 (spec v4, plan v4): one column, no illustration, .card, max-w-3xl, numeric counter, M1 rewritten' }
---

# US-02-01-web — Implementation

Paths under `apps/web/src/`. Re-entry at H2: the rest of the story (plan steps 1-24, 26-29, 31-32) was already implemented and green; this round applies only the H2 deltas.

## Changes (this round)

| File                                                       | Change                                                                                                              | AC   |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---- |
| `features/projects/components/create-project-illustration.tsx` + `.spec.tsx` | Deleted (plan 25, H2)                                                                                   | AC-1 |
| `features/projects/index.ts`                               | Exports `CreateProjectForm` only (plan 27)                                                                          | AC-1 |
| `features/projects/components/create-project-form.tsx`     | Form `gap-6`; actions `border-t border-border pt-6` (plan 26); still no `.card`                                     | AC-1 |
| `app/[locale]/(protected)/projects/create/page.tsx`        | One `max-w-3xl` flex column: heading block, then `<div className="card p-6 sm:p-8">` around the form; no grid, no illustration (plan 30) | AC-1 |

Already in place from earlier rounds: counter `numeric text-right text-xs`, `.gitkeep` removed, helper move (AC-7), BFF adapter and route (AC-6), strings, theme rows.

## Deviations from the plan

None.

## Green run

- `pnpm --filter @archipelago/web lint`: 0 errors, 1 warning (`jsx-a11y/role-supports-aria-props` on `aria-invalid` of the radios in `priority-field.tsx`; the plan's N1 asks for this attribute).
- `pnpm --filter @archipelago/web typecheck`: passed.
- `pnpm --filter @archipelago/web test`: 186 files, 2829 tests passed, 0 failed.
- `pnpm exec prettier --check apps/web/src`: clean.
- Greps: `illustration` in `features/projects`, `@/features/` in `lib`, `features/auth` in projects/hooks/lib: all print nothing.
- Not run: `pnpm --filter @archipelago/web build`, `format:check` for the whole repo.

## Test repairs

None.

## Notes for review

- M1 (real browser, NFR-006, H2) not performed: no browser available; remains `not met` in `tests.md` for HUMAN_ACCEPTANCE.
- The page layout has no jsdom test by design (tests.md); verified by inspection against spec Design.
- The lint warning on radio `aria-invalid` is a non-blocking carry-over from plan N1.
