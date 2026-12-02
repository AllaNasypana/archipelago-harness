---
artifact_type: test_report
story: US-00-19-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-02T10:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-19-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-19-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-19-web/plan.md, version: 1 }
---

# US-00-19-web — Tests

## Tests

| AC    | Test file                                                           | Test name                                                                                  | Level     |
| ----- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------- |
| AC-1  | `apps/web/src/styles/theme.spec.ts`                                 | focus-ring utility › draws a 2px --ring ring with a 1px offset and keeps outline-hidden    | unit      |
| AC-1b | `apps/web/src/features/projects/components/priority-field.spec.tsx` | rings the card with 2px --ring and a 1px offset on keyboard focus, not via focus-ring      | component |
| AC-2  | `apps/web/src/styles/theme.spec.ts`                                 | theme tokens › uses the AA-safe orange for --primary and the softer #cf6a36 for --ring     | unit      |
| AC-2  | `apps/web/src/styles/theme.spec.ts`                                 | two oranges › keeps --primary #c2410c and makes --ring #cf6a36, different from --primary   | unit      |
| AC-3  | `apps/web/src/styles/theme.spec.ts`                                 | `it.each` pairs: `ring` on popover, accent, muted, secondary, success-soft, info-soft, warning-soft (3:1; card, background, primary-soft kept) | unit      |
| AC-4  | existing `theme.spec.ts` field-focus tests, `input.spec.tsx`, `password-input.spec.tsx` | unchanged, pass                                                    | unit      |
| AC-5  | none (docs; REVIEW reads `09a`, `09-styles.md`, `theme.css` comment)  | per plan matrix                                                                            | review    |

The old two `ring #c2410c` assertions in `theme.spec.ts` were changed (renamed, `ring` now `#cf6a36`), a decision change per D-03-11, not a hidden defect. No manual row (plan: US-00-18-ops).

## Stubs

None.

## Red run

`pnpm --filter @archipelago/web exec vitest run src/styles/theme.spec.ts src/features/projects/components/priority-field.spec.tsx src/components/ui/input.spec.tsx src/components/ui/password-input.spec.tsx` — exit 1, 4 failed, 81 passed.

- theme tokens › --primary / --ring (AC-2): `--ring` is `#c2410c`, expected `#cf6a36`.
- two oranges › keeps --primary / --ring (AC-2): `--ring` is `#c2410c`, expected `#cf6a36`.
- focus-ring utility (AC-1): body lacks `focus-visible:ring-offset-1` (still `ring-offset-2`).
- PriorityField (AC-1b): label lacks `has-focus-visible:ring-offset-1`.

## Green on entry

The 7 new AC-3 `ring` pairs pass on entry: the old `#c2410c` also reaches 3:1 on those surfaces. They are regression guards for the new value (`#cf6a36`, 3.30:1 or more per the story), so the AC-2 tests are what drive the change. AC-4 tests pass by design (unchanged).

## Test file hashes

| Test file                                                           | SHA-256                                                            |
| ------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/web/src/styles/theme.spec.ts`                                 | 4cf2d348aeef59b53143479d81008b6969fb58d60724de8f7b1bbfd89699d12b |
| `apps/web/src/features/projects/components/priority-field.spec.tsx` | 5f07f7a136944ecc4eb607db60c44dc0f3f547651567599d1f38ae1712a93a3f |
