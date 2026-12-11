---
artifact_type: test_report
story: US-00-29-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:40:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-29-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-29-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-29-web/plan.md, version: 1 }
---

# US-00-29-web — Tests

## Tests

Only the guard changes at TEST_FIRST (plan → Approach). The 22 moved specs keep their cases and
travel at IMPLEMENTATION with import-only edits (plan → Impact); they are not `update` rows.

| AC       | Test file                                  | Test name                                                                                          | Level            |
| -------- | ------------------------------------------ | -------------------------------------------------------------------------------------------------- | ---------------- |
| AC-1, 2  | `src/components/component-folders.spec.ts` | `src/features/auth/components has no flat .tsx file (AC-1, AC-2)` (new `it.each` row of the root)  | update, unit     |
| AC-2     | `src/components/component-folders.spec.ts` | existing fixture cases (flat file named by path, `.ts` and `x/index.tsx` pass, no descent): green  | update, unit     |
| AC-1, 3, 4 | `pnpm turbo run lint typecheck test build --filter=@archipelago/web` | typecheck and build resolve every moved import; `ls` shows the 20 folders; `git diff -M --stat` shows 54 renames | command (IMPLEMENTATION) |

Manual checks: none (plan → Manual checks).

## Stubs

None.

## Red run

`pnpm exec vitest run src/components/component-folders.spec.ts` (apps/web): exit 1, 1 failed, 10 passed.

- `src/features/auth/components has no flat .tsx file (AC-1, AC-2)`: fails at the `expect`
  (expected `[]` → received the flat `features/auth/components/<file>.tsx` paths).

## Green on entry

The other 10 cases of the file (fixtures and the five existing roots) pass on entry: they test
`flatComponentFiles` on temporary roots and the earlier roots, which the root addition does not
change. The comment lines pass `node scripts/pattern-check.mjs --width` (0 to rewrap).

## Test file hashes

| Test file                                  | SHA-256                                                            |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `src/components/component-folders.spec.ts` | d88d9b7d713367ed923ab498e843266728d4584e82fcc21523e5c22e6d02398e |
