---
artifact_type: test_report
story: US-00-32-web
layer: web
version: 1
status: APPROVED
updated_at: 2026-12-11T17:07:00Z
produced_by: test-writer
inputs:
  - { path: docs/stories/epic-00/US-00-32-web/story.md, version: 2 }
  - { path: docs/stories/epic-00/US-00-32-web/spec.md, version: 1 }
  - { path: docs/stories/epic-00/US-00-32-web/plan.md, version: 1 }
---

# US-00-32-web — Tests

Only plan rows 1 and 2 are written now; moved specs travel with their files at IMPLEMENTATION
(plan → Impact). AC-3 (other specs, lint) and AC-4 (diff, grep, typecheck, build) are checks of
IMPLEMENTATION and REVIEW, not new tests.

## Tests

| AC       | Test file                                           | Test name                                                                      | Level     |
| -------- | --------------------------------------------------- | ------------------------------------------------------------------------------ | --------- |
| AC-1, 2  | `apps/web/src/components/component-folders.spec.ts` | `src/components/layout has no flat .tsx file (AC-1, AC-2)` (`it.each`, new)    | unit, update |
| AC-1, 2  | `apps/web/src/components/component-folders.spec.ts` | `src/features/i18n/components has no flat .tsx file (AC-1, AC-2)` (new)        | unit, update |
| AC-1, 2  | `apps/web/src/components/component-folders.spec.ts` | `src/providers has no flat .tsx file (AC-1, AC-2)` (new; `.ts` contexts allowed) | unit, update |
| AC-2     | `apps/web/src/components/component-folders.spec.ts` | `names a flat provider by its path relative to src (AC-2)` (new, fixture)      | unit, update |
| AC-3     | `apps/web/src/styles/theme.spec.ts`                 | `draws the logo mark in accent-bright, not primary (AC-1)` (path literal)      | unit, update |
| AC-3     | `apps/web/src/styles/theme.spec.ts`                 | `uses accent-bright only in the field-focus utility and the logo (AC-1)`       | unit, update |

## Stubs

None.

## Red run

`pnpm exec vitest run src/components/component-folders.spec.ts src/styles/theme.spec.ts` in
`apps/web`: exit 1, 5 failed, 72 passed.

- layout has no flat .tsx file: expected the 34 flat `.tsx` names → `[]`.
- features/i18n/components has no flat .tsx file: 5 flat files → `[]`.
- providers has no flat .tsx file: 4 flat files → `[]` (flat `.ts` contexts not counted).
- draws the logo mark in accent-bright: `logo-mark/index.tsx` not found (read fails).
- uses accent-bright only in the field-focus utility and the logo: file list holds
  `logo-mark.tsx`, expected `logo-mark/index.tsx` (`toEqual`).

The new fixture case `names a flat provider…` passes on entry: the helper is root-independent
(plan Decisions, F3); it guards the `providers` naming rule.

## Green on entry

Re-entry only: none.

## Test file hashes

| Test file                                           | SHA-256                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `apps/web/src/components/component-folders.spec.ts` | f06f04e714bd2319b14c0e0cb3fb58b2c74b43becbca4654e83cc7b0388fa4c2 |
| `apps/web/src/styles/theme.spec.ts`                 | 36ddaf76c7bc206c2806cb79d5e46b575a29dba9707a93526b81f2832a405a05 |
