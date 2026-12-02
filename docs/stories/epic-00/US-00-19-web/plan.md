---
artifact_type: implementation_plan
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T10:20:00Z
produced_by: implementation-planner
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/context.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/spec-review.md, version: 1 }
---

# US-00-19-web — Plan

## Approach

One token value, two offset classes and two pattern docs change; no new file, token, utility or
abstraction. `--ring` gets `#cf6a36` in `theme.css`; `focus-ring` and the Priority option card
move from `ring-offset-2` to `ring-offset-1`. Every button, link, pill, menu item and checkbox
that uses `focus-ring` follows without being edited (spec Components). jsdom computes no
Tailwind, so AC-1, AC-1b are proved by class assertions on the utility body and the label; AC-2,
AC-3 by token and contrast assertions in `theme.spec.ts`. Visible ring, mouse click, forced colors
and Safari belong to US-00-18-ops (D-03-09), so no manual row here.

## Changes

Order: tokens → utilities → component → specs → docs. The spec edits (rows 4, 5) are TEST_FIRST's;
the implementor owns rows 1–3, 6, 7.

| #   | File (create / modify)                                               | What and why                                                                                                                                                                                                                                                                                                     | AC           |
| --- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1   | modify `apps/web/src/styles/theme.css`                               | l.47 `--ring: #cf6a36;` with a new comment (spec Exact changes: muted orange, no longer `--primary`, 3:1 on every control surface, `theme.spec.ts`). Header sentence (l.3–4) may add `--ring` as a third orange (spec-review F2, optional). `--color-ring` mapping (l.84) stays.                                 | AC-2, AC-5   |
| 2   | modify `apps/web/src/styles/utilities.css`                           | `focus-ring` body: `focus-visible:ring-offset-2` → `focus-visible:ring-offset-1`; the rest and the `field-focus`, `link` utilities untouched.                                                                                                                                                                      | AC-1, AC-4   |
| 3   | modify `apps/web/src/features/projects/components/priority-field.tsx` | l.35 label class string: only `has-focus-visible:ring-offset-2` → `has-focus-visible:ring-offset-1`. Role unchanged (UI component).                                                                                                                                                                               | AC-1b        |
| 4   | modify `apps/web/src/styles/theme.spec.ts`                           | Tests table of the spec: split/rename the l.48–51 test (`primary` `#c2410c`, `ring` `#cf6a36`); l.70–73 test `ring` `#cf6a36` and `!== primary`; add `ring` pairs on `popover`, `accent`, `muted`, `secondary`, `success-soft`, `info-soft`, `warning-soft` (3) to `it.each`; new `focus-ring` body test. | AC-1, 2, 3   |
| 5   | modify `apps/web/src/features/projects/components/priority-field.spec.tsx` | One test: `radio.closest('label')` has `has-focus-visible:ring-2`, `ring-ring`, `ring-offset-1`; no `ring-offset-2`; not the `focus-ring` class.                                                                                                                                                         | AC-1b        |
| 6   | modify `apps/web/docs/patterns/09a-interactive-elements.md`          | Focus row (l.26): 2px `--ring` `#cf6a36` (muted orange, not `--primary`), 1px offset; option card keeps its own `has-focus-visible:` ring, same 2px / 1px; fields keep `field-focus`. Cite D-03-11, D-03-12.                                                                                                      | AC-5         |
| 7   | modify `apps/web/docs/patterns/09-styles.md`                         | "Two oranges" bullet (l.15): drop `/ --ring` from the `#c2410c` sentence; add `--ring` `#cf6a36` as the button/link focus ring (2px, 1px offset). `focus-ring` example (l.25) `ring-offset-1`. Cite D-03-11, D-03-12 (US-00-19-web).                                                                                | AC-5         |

## Impact

- All `focus-ring` users (`buttonVariants`, `link`, pills, menu items, checkbox) change ring color
  and offset only; no layout shift (ring is a box-shadow). Not edited.
- Only `theme.spec.ts` assertions on `ring` change, because D-03-11 supersedes D-01-22 (a decision
  change, not a hidden defect). `field-focus`, `link`, `input.spec.tsx`, `password-input.spec.tsx`
  stay unchanged and must pass (AC-4).
- `globals.css` `outline-ring/50` follows the token; not edited (spec Open points).
- `docs/design/` untouched; Promote list in spec Open points goes to HUMAN_ACCEPTANCE.
- Other tests that grep `ring-offset-2` or `#c2410c` as ring: a repo grep (spec-review
  Completeness) finds none outside the files above; implementor re-greps `ring-offset` and
  `--ring` before finishing.

## Migration

None (no Prisma, no BFF data).

## Decisions

- No library, pattern or Next.js API is introduced; no Next docs cited (spec Route row). No ADR
  needed: D-03-11 and D-03-12 are epic decisions.
- Priority card keeps its own `has-focus-visible:` classes (D-03-12) rather than adopting
  `focus-ring`: it ring-styles the label, not the input, so the utility does not apply.
- `theme.spec.ts` splits the combined `--primary`/`--ring` assertion instead of deleting it, so
  `--primary` stays pinned (AC-2).

## AC → test matrix

| AC   | Test level | Test file                                                                  | Cases                                                                                                                                                                                   |
| ---- | ---------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AC-1 | unit       | `apps/web/src/styles/theme.spec.ts`                                        | `focus-ring` body has `focus-visible:ring-2`, `ring-ring`, `ring-offset-1`, `outline-hidden`; no `ring-offset-2`; `link` still contains `focus-ring` (existing)                          |
| AC-1b | component | `apps/web/src/features/projects/components/priority-field.spec.tsx`        | label has `has-focus-visible:ring-2`, `ring-ring`, `ring-offset-1`; not `ring-offset-2`; not `focus-ring`                                                                               |
| AC-2 | unit       | `apps/web/src/styles/theme.spec.ts`                                        | `primary` is `#c2410c`; `ring` is `#cf6a36`; `ring` differs from `primary`                                                                                                              |
| AC-3 | unit       | `apps/web/src/styles/theme.spec.ts`                                        | `ring` ≥ 3:1 on card, popover, background, primary-soft, accent, muted, secondary, success-soft, info-soft, warning-soft (10 pairs)                                                      |
| AC-4 | unit, component | `theme.spec.ts` (`field-focus` tests), `input.spec.tsx`, `password-input.spec.tsx` | Existing, unchanged: `border-accent-bright`, no `ring`/shadow; must still pass                                                                                                          |
| AC-5 | review     | `09a-interactive-elements.md`, `09-styles.md`, `theme.css` comment         | No automated test; REVIEW reads the three texts (`#cf6a36`, not `--primary`, 1px offset). `theme.spec.ts` reads `ring-offset-1` in the `09-styles` example only if cheap: not planned.     |

## Checks

`pnpm --filter @archipelago/web prisma:generate`, then `pnpm --filter @archipelago/web` `lint`,
`typecheck`, `test`; `pnpm format:check`. Targeted: `pnpm --filter @archipelago/web exec vitest run
src/styles/theme.spec.ts src/features/projects/components/priority-field.spec.tsx
src/components/ui/input.spec.tsx src/components/ui/password-input.spec.tsx`. Grep
`ring-offset-2` in `apps/web/src` and `apps/web/docs/patterns`: no hit.
